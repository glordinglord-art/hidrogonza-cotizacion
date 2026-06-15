import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateClienteDto } from './dto/create-cliente.dto';
import { UpdateClienteDto } from './dto/update-cliente.dto';

@Injectable()
export class ClientesService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateClienteDto) {
    return this.prisma.cliente.create({ data: dto });
  }

  findAll(q?: string) {
    const where: Prisma.ClienteWhereInput = q
      ? {
          OR: [
            { empresa: { contains: q, mode: 'insensitive' } },
            { nit: { contains: q, mode: 'insensitive' } },
            { contacto: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {};
    return this.prisma.cliente.findMany({
      where,
      orderBy: { empresa: 'asc' },
    });
  }

  async findOne(id: string) {
    const cliente = await this.prisma.cliente.findUnique({ where: { id } });
    if (!cliente) throw new NotFoundException('Cliente no encontrado');
    return cliente;
  }

  async update(id: string, dto: UpdateClienteDto) {
    await this.findOne(id);
    return this.prisma.cliente.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    const usado = await this.prisma.cotizacion.count({
      where: { clienteId: id },
    });
    if (usado > 0) {
      throw new NotFoundException(
        'No se puede eliminar: el cliente tiene cotizaciones asociadas',
      );
    }
    await this.prisma.cliente.delete({ where: { id } });
    return { ok: true };
  }
}
