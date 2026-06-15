import { Module } from '@nestjs/common';
import { CotizacionesService } from './cotizaciones.service';
import { CotizacionesController } from './cotizaciones.controller';
import { EmpresaModule } from '../empresa/empresa.module';
import { PdfModule } from '../pdf/pdf.module';

@Module({
  imports: [EmpresaModule, PdfModule],
  controllers: [CotizacionesController],
  providers: [CotizacionesService],
  exports: [CotizacionesService],
})
export class CotizacionesModule {}
