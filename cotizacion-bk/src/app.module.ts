import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { CategoriasModule } from './categorias/categorias.module';
import { ProductosModule } from './productos/productos.module';
import { ClientesModule } from './clientes/clientes.module';
import { EmpresaModule } from './empresa/empresa.module';
import { CotizacionesModule } from './cotizaciones/cotizaciones.module';
import { PlantillasModule } from './plantillas/plantillas.module';
import { PdfModule } from './pdf/pdf.module';

@Module({
  imports: [
    PrismaModule,
    CategoriasModule,
    ProductosModule,
    ClientesModule,
    EmpresaModule,
    CotizacionesModule,
    PlantillasModule,
    PdfModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
