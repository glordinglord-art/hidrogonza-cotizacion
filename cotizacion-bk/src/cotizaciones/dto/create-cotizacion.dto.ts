import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  AlcanceDescuento,
  EstadoCotizacion,
  TipoDescuento,
} from '@prisma/client';

export class CotizacionItemDto {
  // Si se da productoId, se toma snapshot del producto (precio/nombre overridable).
  @IsOptional()
  @IsUUID()
  productoId?: string;

  // Linea manual o override del snapshot
  @IsOptional()
  @IsString()
  @MaxLength(50)
  codigo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  descripcion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  unidad?: string;

  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  cantidad: number;

  // Override del precio del producto (opcional)
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precioUnitario?: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  descuentoPct?: number;

  // Override del IVA (si no, usa el del producto o el default de empresa)
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  ivaPct?: number;
}

export class CotizacionDescuentoDto {
  @IsEnum(TipoDescuento)
  tipo: TipoDescuento;

  @IsEnum(AlcanceDescuento)
  alcance: AlcanceDescuento;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  valor: number;

  @IsOptional()
  @IsUUID()
  categoriaId?: string;

  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  productoIds?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(200)
  descripcion?: string;
}

export class CreateCotizacionDto {
  @IsUUID()
  clienteId: string;

  @IsOptional()
  @IsUUID()
  plantillaId?: string;

  @IsOptional()
  @IsString()
  fecha?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  validezDias?: number;

  @IsOptional()
  @IsEnum(EstadoCotizacion)
  estado?: EstadoCotizacion;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notas?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CotizacionItemDto)
  items: CotizacionItemDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CotizacionDescuentoDto)
  descuentos?: CotizacionDescuentoDto[];
}
