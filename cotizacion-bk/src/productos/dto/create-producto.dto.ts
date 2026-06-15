import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateProductoDto {
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  codigo: string;

  @IsString()
  @MinLength(1)
  @MaxLength(200)
  nombre: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  descripcion?: string;

  @IsOptional()
  @IsUUID()
  categoriaId?: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precioUnitario: number;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  unidad?: string;

  // IVA en porcentaje (0-100). Si se omite, se usa el default de empresa.
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  iva?: number;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
