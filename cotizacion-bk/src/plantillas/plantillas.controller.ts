import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { PlantillasService } from './plantillas.service';
import { UpsertPlantillaDto } from './dto/plantilla.dto';

@Controller('plantillas')
export class PlantillasController {
  constructor(private readonly plantillas: PlantillasService) {}

  @Get('default')
  getDefault() {
    return this.plantillas.getDefault();
  }

  @Patch('default')
  updateDefault(@Body() dto: UpsertPlantillaDto) {
    return this.plantillas.updateDefault(dto);
  }

  @Get()
  findAll() {
    return this.plantillas.findAll();
  }

  @Post()
  create(@Body() dto: UpsertPlantillaDto) {
    return this.plantillas.create(dto);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.plantillas.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpsertPlantillaDto) {
    return this.plantillas.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.plantillas.remove(id);
  }
}
