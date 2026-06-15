import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateEmpresaDto } from './dto/update-empresa.dto';

@Injectable()
export class EmpresaService {
  constructor(private readonly prisma: PrismaService) {}

  // Config es singleton: devuelve la unica fila, la crea con defaults si no existe.
  async get() {
    const existing = await this.prisma.empresaConfig.findFirst();
    if (existing) return existing;
    return this.prisma.empresaConfig.create({
      data: { nombre: 'Mi Empresa' },
    });
  }

  async update(dto: UpdateEmpresaDto) {
    const current = await this.get();
    return this.prisma.empresaConfig.update({
      where: { id: current.id },
      data: dto,
    });
  }
}
