import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductoDto } from './dto/create-producto.dto';
import { UpdateProductoDto } from './dto/update-producto.dto';
import { QueryProductoDto } from './dto/query-producto.dto';

@Injectable()
export class ProductosService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateProductoDto) {
    await this.assertCategoria(dto.categoriaId);
    try {
      return await this.prisma.producto.create({ data: dto });
    } catch (e) {
      throw this.mapError(e);
    }
  }

  async findAll(query: QueryProductoDto) {
    const page = query.page && query.page > 0 ? query.page : 1;
    const pageSize =
      query.pageSize && query.pageSize > 0 ? Math.min(query.pageSize, 100) : 20;

    const where: Prisma.ProductoWhereInput = {};
    if (query.categoriaId) where.categoriaId = query.categoriaId;
    if (query.activo !== undefined) where.activo = query.activo === 'true';
    if (query.q) {
      where.OR = [
        { nombre: { contains: query.q, mode: 'insensitive' } },
        { codigo: { contains: query.q, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await this.prisma.$transaction([
      this.prisma.producto.findMany({
        where,
        include: { categoria: true },
        orderBy: { nombre: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.producto.count({ where }),
    ]);

    return { data, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  async findOne(id: string) {
    const producto = await this.prisma.producto.findUnique({
      where: { id },
      include: { categoria: true },
    });
    if (!producto) throw new NotFoundException('Producto no encontrado');
    return producto;
  }

  async update(id: string, dto: UpdateProductoDto) {
    await this.findOne(id);
    await this.assertCategoria(dto.categoriaId);
    try {
      return await this.prisma.producto.update({ where: { id }, data: dto });
    } catch (e) {
      throw this.mapError(e);
    }
  }

  async remove(id: string) {
    await this.findOne(id);
    // Si el producto esta usado en cotizaciones, no se borra: se desactiva.
    const usado = await this.prisma.cotizacionItem.count({
      where: { productoId: id },
    });
    if (usado > 0) {
      return this.prisma.producto.update({
        where: { id },
        data: { activo: false },
      });
    }
    await this.prisma.producto.delete({ where: { id } });
    return { ok: true };
  }

  private async assertCategoria(categoriaId?: string) {
    if (!categoriaId) return;
    const exists = await this.prisma.categoria.findUnique({
      where: { id: categoriaId },
    });
    if (!exists) throw new BadRequestException('La categoria no existe');
  }

  private mapError(e: unknown) {
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      e.code === 'P2002'
    ) {
      return new ConflictException('Ya existe un producto con ese codigo');
    }
    return e;
  }
}
