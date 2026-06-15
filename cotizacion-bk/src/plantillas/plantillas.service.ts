import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UpsertPlantillaDto } from './dto/plantilla.dto';
import {
  DEFAULT_PLANTILLA_CONFIG,
  mergeConfig,
  PlantillaConfig,
} from './plantilla.config';

@Injectable()
export class PlantillasService {
  constructor(private readonly prisma: PrismaService) {}

  // Devuelve la plantilla por defecto; la crea si no existe ninguna.
  async getDefault() {
    const def = await this.prisma.plantilla.findFirst({
      where: { esDefault: true },
    });
    if (def) return def;
    return this.prisma.plantilla.create({
      data: {
        nombre: 'Plantilla por defecto',
        esDefault: true,
        config: DEFAULT_PLANTILLA_CONFIG as unknown as Prisma.InputJsonValue,
      },
    });
  }

  // Config efectiva para una plantilla (o la default) con defaults aplicados.
  async configFor(plantillaId?: string | null): Promise<PlantillaConfig> {
    let plantilla = plantillaId
      ? await this.prisma.plantilla.findUnique({ where: { id: plantillaId } })
      : null;
    if (!plantilla) plantilla = await this.getDefault();
    return mergeConfig(plantilla.config as Partial<PlantillaConfig>);
  }

  findAll() {
    return this.prisma.plantilla.findMany({ orderBy: { createdAt: 'asc' } });
  }

  async findOne(id: string) {
    const p = await this.prisma.plantilla.findUnique({ where: { id } });
    if (!p) throw new NotFoundException('Plantilla no encontrada');
    return p;
  }

  async updateDefault(dto: UpsertPlantillaDto) {
    const def = await this.getDefault();
    const mergedConfig = {
      ...mergeConfig(def.config as Partial<PlantillaConfig>),
      ...(dto.config ?? {}),
    };
    return this.prisma.plantilla.update({
      where: { id: def.id },
      data: {
        nombre: dto.nombre,
        config: mergedConfig as unknown as Prisma.InputJsonValue,
      },
    });
  }

  async create(dto: UpsertPlantillaDto) {
    return this.prisma.plantilla.create({
      data: {
        nombre: dto.nombre ?? 'Nueva plantilla',
        config: mergeConfig(dto.config) as unknown as Prisma.InputJsonValue,
      },
    });
  }

  async update(id: string, dto: UpsertPlantillaDto) {
    const p = await this.findOne(id);
    const mergedConfig = {
      ...mergeConfig(p.config as Partial<PlantillaConfig>),
      ...(dto.config ?? {}),
    };
    return this.prisma.plantilla.update({
      where: { id },
      data: {
        nombre: dto.nombre,
        config: mergedConfig as unknown as Prisma.InputJsonValue,
      },
    });
  }

  async remove(id: string) {
    const p = await this.findOne(id);
    if (p.esDefault)
      throw new NotFoundException('No se puede eliminar la plantilla por defecto');
    await this.prisma.plantilla.delete({ where: { id } });
    return { ok: true };
  }
}
