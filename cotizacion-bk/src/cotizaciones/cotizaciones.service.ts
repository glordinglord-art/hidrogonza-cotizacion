import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EstadoCotizacion, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CotizacionDescuentoDto,
  CotizacionItemDto,
  CreateCotizacionDto,
} from './dto/create-cotizacion.dto';
import { UpdateCotizacionDto } from './dto/update-cotizacion.dto';
import {
  calcularCotizacion,
  CalcLineInput,
  CalcDescuentoInput,
} from './cotizacion.calc';

interface PreparedItem {
  productoId: string | null;
  categoriaId: string | null;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  unidad: string;
  cantidad: number;
  precioUnitario: number;
  descuentoPct: number;
  ivaPct: number;
}

@Injectable()
export class CotizacionesService {
  constructor(private readonly prisma: PrismaService) {}

  // ------------------------------------------------------------------ helpers
  // Construye los items con snapshot de producto + IVA por defecto de empresa.
  private async prepareItems(
    dtoItems: CotizacionItemDto[],
    ivaDefault: number,
  ): Promise<PreparedItem[]> {
    const ids = dtoItems
      .map((i) => i.productoId)
      .filter((x): x is string => !!x);
    const productos = ids.length
      ? await this.prisma.producto.findMany({ where: { id: { in: ids } } })
      : [];
    const byId = new Map(productos.map((p) => [p.id, p]));

    return dtoItems.map((it) => {
      if (it.productoId) {
        const p = byId.get(it.productoId);
        if (!p)
          throw new BadRequestException(
            `Producto ${it.productoId} no existe`,
          );
        return {
          productoId: p.id,
          categoriaId: p.categoriaId,
          codigo: it.codigo ?? p.codigo,
          nombre: it.nombre ?? p.nombre,
          descripcion: it.descripcion ?? p.descripcion,
          unidad: it.unidad ?? p.unidad,
          cantidad: it.cantidad,
          precioUnitario: it.precioUnitario ?? Number(p.precioUnitario),
          descuentoPct: it.descuentoPct ?? 0,
          ivaPct:
            it.ivaPct ?? (p.iva != null ? Number(p.iva) : ivaDefault),
        };
      }
      // Linea manual
      if (!it.codigo || !it.nombre || it.precioUnitario == null)
        throw new BadRequestException(
          'Linea manual requiere codigo, nombre y precioUnitario',
        );
      return {
        productoId: null,
        categoriaId: null,
        codigo: it.codigo,
        nombre: it.nombre,
        descripcion: it.descripcion ?? null,
        unidad: it.unidad ?? 'unidad',
        cantidad: it.cantidad,
        precioUnitario: it.precioUnitario,
        descuentoPct: it.descuentoPct ?? 0,
        ivaPct: it.ivaPct ?? ivaDefault,
      };
    });
  }

  private toCalcInputs(items: PreparedItem[]): CalcLineInput[] {
    return items.map((i) => ({
      productoId: i.productoId,
      categoriaId: i.categoriaId,
      cantidad: i.cantidad,
      precioUnitario: i.precioUnitario,
      descuentoPct: i.descuentoPct,
      ivaPct: i.ivaPct,
    }));
  }

  private toCalcDescuentos(
    descuentos: CotizacionDescuentoDto[] = [],
  ): CalcDescuentoInput[] {
    return descuentos.map((d) => ({
      tipo: d.tipo,
      alcance: d.alcance,
      valor: d.valor,
      categoriaId: d.categoriaId,
      productoIds: d.productoIds,
    }));
  }

  // --------------------------------------------------------------------- create
  async create(dto: CreateCotizacionDto, usuarioId?: string) {
    const cliente = await this.prisma.cliente.findUnique({
      where: { id: dto.clienteId },
    });
    if (!cliente) throw new BadRequestException('El cliente no existe');

    const empresa = await this.getEmpresaConfig();
    const items = await this.prepareItems(dto.items, Number(empresa.ivaDefault));
    const calc = calcularCotizacion(
      this.toCalcInputs(items),
      this.toCalcDescuentos(dto.descuentos),
    );

    return this.prisma.$transaction(async (tx) => {
      // Consecutivo atomico
      const empresaUpd = await tx.empresaConfig.update({
        where: { id: empresa.id },
        data: { consecutivo: { increment: 1 } },
      });
      const numero = `${empresaUpd.prefijoCotizacion}-${String(
        empresaUpd.consecutivo,
      ).padStart(4, '0')}`;

      const cot = await tx.cotizacion.create({
        data: {
          numero,
          clienteId: dto.clienteId,
          plantillaId: dto.plantillaId,
          usuarioId,
          fecha: dto.fecha ? new Date(dto.fecha) : undefined,
          validezDias: dto.validezDias,
          estado: dto.estado,
          notas: dto.notas,
          subtotal: calc.subtotal,
          descuentoTotal: calc.descuentoTotal,
          ivaTotal: calc.ivaTotal,
          total: calc.total,
          items: {
            create: items.map((it, i) => ({
              productoId: it.productoId,
              codigo: it.codigo,
              nombre: it.nombre,
              descripcion: it.descripcion,
              unidad: it.unidad,
              cantidad: it.cantidad,
              precioUnitario: it.precioUnitario,
              descuentoPct: it.descuentoPct,
              ivaPct: it.ivaPct,
              subtotal: calc.lineas[i].base,
              orden: i,
            })),
          },
          descuentos: {
            create: (dto.descuentos ?? []).map((d) => ({
              tipo: d.tipo,
              alcance: d.alcance,
              valor: d.valor,
              categoriaId: d.categoriaId,
              productoIds: d.productoIds ?? [],
              descripcion: d.descripcion,
            })),
          },
        },
        include: { items: true, descuentos: true, cliente: true },
      });

      await tx.auditLog.create({
        data: {
          cotizacionId: cot.id,
          usuarioId,
          accion: 'CREAR',
          detalle: { numero, total: calc.total } as Prisma.InputJsonValue,
        },
      });

      return cot;
    });
  }

  // ---------------------------------------------------------------------- read
  async findAll(params: {
    q?: string;
    estado?: EstadoCotizacion;
    clienteId?: string;
    page?: number;
    pageSize?: number;
  }) {
    const page = params.page && params.page > 0 ? params.page : 1;
    const pageSize =
      params.pageSize && params.pageSize > 0
        ? Math.min(params.pageSize, 100)
        : 20;

    const where: Prisma.CotizacionWhereInput = {};
    if (params.estado) where.estado = params.estado;
    if (params.clienteId) where.clienteId = params.clienteId;
    if (params.q) {
      where.OR = [
        { numero: { contains: params.q, mode: 'insensitive' } },
        { cliente: { empresa: { contains: params.q, mode: 'insensitive' } } },
      ];
    }

    const [data, total] = await this.prisma.$transaction([
      this.prisma.cotizacion.findMany({
        where,
        include: {
          cliente: true,
          _count: { select: { items: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.cotizacion.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async findOne(id: string) {
    const cot = await this.prisma.cotizacion.findUnique({
      where: { id },
      include: {
        cliente: true,
        plantilla: true,
        items: { orderBy: { orden: 'asc' } },
        descuentos: true,
        auditLogs: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!cot) throw new NotFoundException('Cotizacion no encontrada');
    return cot;
  }

  // -------------------------------------------------------------------- update
  async update(id: string, dto: UpdateCotizacionDto, usuarioId?: string) {
    const current = await this.findOne(id);
    const empresa = await this.getEmpresaConfig();

    // Si vienen items, se recalcula y reemplazan items + descuentos.
    let calcData: Record<string, number> | undefined;
    let newItems: PreparedItem[] | undefined;
    if (dto.items) {
      newItems = await this.prepareItems(dto.items, Number(empresa.ivaDefault));
      const calc = calcularCotizacion(
        this.toCalcInputs(newItems),
        this.toCalcDescuentos(dto.descuentos ?? this.descToDto(current)),
      );
      calcData = {
        subtotal: calc.subtotal,
        descuentoTotal: calc.descuentoTotal,
        ivaTotal: calc.ivaTotal,
        total: calc.total,
      };
      // adjuntar base por linea para persistir
      (newItems as PreparedItem[]).forEach((it, i) => {
        (it as PreparedItem & { _base?: number })._base = calc.lineas[i].base;
      });
    }

    return this.prisma.$transaction(async (tx) => {
      if (newItems) {
        await tx.cotizacionItem.deleteMany({ where: { cotizacionId: id } });
        await tx.cotizacionDescuento.deleteMany({ where: { cotizacionId: id } });
        await tx.cotizacionItem.createMany({
          data: newItems.map((it, i) => ({
            cotizacionId: id,
            productoId: it.productoId,
            codigo: it.codigo,
            nombre: it.nombre,
            descripcion: it.descripcion,
            unidad: it.unidad,
            cantidad: it.cantidad,
            precioUnitario: it.precioUnitario,
            descuentoPct: it.descuentoPct,
            ivaPct: it.ivaPct,
            subtotal: (it as PreparedItem & { _base?: number })._base ?? 0,
            orden: i,
          })),
        });
        if (dto.descuentos) {
          await tx.cotizacionDescuento.createMany({
            data: dto.descuentos.map((d) => ({
              cotizacionId: id,
              tipo: d.tipo,
              alcance: d.alcance,
              valor: d.valor,
              categoriaId: d.categoriaId,
              productoIds: d.productoIds ?? [],
              descripcion: d.descripcion,
            })),
          });
        }
      }

      const cot = await tx.cotizacion.update({
        where: { id },
        data: {
          clienteId: dto.clienteId,
          plantillaId: dto.plantillaId,
          fecha: dto.fecha ? new Date(dto.fecha) : undefined,
          validezDias: dto.validezDias,
          estado: dto.estado,
          notas: dto.notas,
          ...calcData,
        },
        include: { items: true, descuentos: true, cliente: true },
      });

      await tx.auditLog.create({
        data: {
          cotizacionId: id,
          usuarioId,
          accion: 'EDITAR',
          detalle: {
            antes: { total: Number(current.total) },
            despues: { total: Number(cot.total) },
          } as Prisma.InputJsonValue,
        },
      });

      return cot;
    });
  }

  // -------------------------------------------------------------- cambiar estado
  async cambiarEstado(
    id: string,
    estado: EstadoCotizacion,
    usuarioId?: string,
  ) {
    const current = await this.findOne(id);
    const cot = await this.prisma.cotizacion.update({
      where: { id },
      data: { estado },
    });
    await this.prisma.auditLog.create({
      data: {
        cotizacionId: id,
        usuarioId,
        accion: 'CAMBIAR_ESTADO',
        detalle: {
          de: current.estado,
          a: estado,
        } as Prisma.InputJsonValue,
      },
    });
    return cot;
  }

  // -------------------------------------------------------------------- remove
  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.cotizacion.delete({ where: { id } });
    return { ok: true };
  }

  // ------------------------------------------------------------------ internals
  private async getEmpresaConfig() {
    const existing = await this.prisma.empresaConfig.findFirst();
    if (existing) return existing;
    return this.prisma.empresaConfig.create({ data: { nombre: 'Mi Empresa' } });
  }

  private descToDto(cot: {
    descuentos: {
      tipo: string;
      alcance: string;
      valor: Prisma.Decimal;
      categoriaId: string | null;
      productoIds: string[];
      descripcion: string | null;
    }[];
  }): CotizacionDescuentoDto[] {
    return cot.descuentos.map((d) => ({
      tipo: d.tipo as CotizacionDescuentoDto['tipo'],
      alcance: d.alcance as CotizacionDescuentoDto['alcance'],
      valor: Number(d.valor),
      categoriaId: d.categoriaId ?? undefined,
      productoIds: d.productoIds,
      descripcion: d.descripcion ?? undefined,
    }));
  }
}
