import { Body, Controller, Get, Patch } from '@nestjs/common';
import { EmpresaService } from './empresa.service';
import { UpdateEmpresaDto } from './dto/update-empresa.dto';

@Controller('empresa')
export class EmpresaController {
  constructor(private readonly empresa: EmpresaService) {}

  @Get()
  get() {
    return this.empresa.get();
  }

  @Patch()
  update(@Body() dto: UpdateEmpresaDto) {
    return this.empresa.update(dto);
  }
}
