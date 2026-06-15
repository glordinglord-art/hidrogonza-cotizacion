import { Transform } from 'class-transformer';
import { IsBooleanString, IsOptional, IsString, IsUUID } from 'class-validator';

export class QueryProductoDto {
  // Busqueda por nombre o codigo
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsUUID()
  categoriaId?: string;

  // "true" / "false" como string en query param
  @IsOptional()
  @IsBooleanString()
  activo?: string;

  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  page?: number;

  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  pageSize?: number;
}
