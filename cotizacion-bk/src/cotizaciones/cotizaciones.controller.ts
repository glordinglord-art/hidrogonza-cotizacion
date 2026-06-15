import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { EstadoCotizacion } from '@prisma/client';
import { CotizacionesService } from './cotizaciones.service';
import { CreateCotizacionDto } from './dto/create-cotizacion.dto';
import { UpdateCotizacionDto } from './dto/update-cotizacion.dto';
import { CambiarEstadoDto } from './dto/estado-cotizacion.dto';
import { PdfService } from '../pdf/pdf.service';

@Controller('cotizaciones')
export class CotizacionesController {
  constructor(
    private readonly cotizaciones: CotizacionesService,
    private readonly pdf: PdfService,
  ) {}

  @Post()
  create(@Body() dto: CreateCotizacionDto) {
    return this.cotizaciones.create(dto);
  }

  @Get()
  findAll(
    @Query('q') q?: string,
    @Query('estado') estado?: EstadoCotizacion,
    @Query('clienteId') clienteId?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.cotizaciones.findAll({
      q,
      estado,
      clienteId,
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
    });
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.cotizaciones.findOne(id);
  }

  @Get(':id/pdf')
  async pdfCotizacion(
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
    @Query('download') download?: string,
  ) {
    const { buffer, numero } = await this.pdf.generarCotizacion(id);
    const disp = download === '1' ? 'attachment' : 'inline';
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${disp}; filename="${numero}.pdf"`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCotizacionDto,
  ) {
    return this.cotizaciones.update(id, dto);
  }

  @Patch(':id/estado')
  cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CambiarEstadoDto,
  ) {
    return this.cotizaciones.cambiarEstado(id, dto.estado);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.cotizaciones.remove(id);
  }
}
