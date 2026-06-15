import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsHexColor,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class PlantillaConfigDto {
  @IsOptional()
  @IsHexColor()
  colorPrimario?: string;

  @IsOptional()
  @IsHexColor()
  colorTexto?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  encabezado?: string;

  @IsOptional()
  @IsBoolean()
  mostrarLogo?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500000) // permite dataURL base64 de logo
  logoUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  terminos?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  piePagina?: string;

  @IsOptional()
  @IsBoolean()
  mostrarColumnaIva?: boolean;

  @IsOptional()
  @IsBoolean()
  mostrarColumnaDescuento?: boolean;
}

export class UpsertPlantillaDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nombre?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => PlantillaConfigDto)
  config?: PlantillaConfigDto;
}
