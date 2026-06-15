import { Module } from '@nestjs/common';
import { PdfService } from './pdf.service';
import { PlantillasModule } from '../plantillas/plantillas.module';

@Module({
  imports: [PlantillasModule],
  providers: [PdfService],
  exports: [PdfService],
})
export class PdfModule {}
