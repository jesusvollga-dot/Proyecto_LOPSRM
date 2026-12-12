import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Min,
  ValidateNested,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';

export class DetalleEstimacionInputDto {
  @ApiProperty({ example: 1, description: 'ID del concepto del catálogo' })
  @IsInt({ message: 'El ID del concepto debe ser un número entero.' })
  @IsPositive({ message: 'El ID del concepto debe ser positivo.' })
  id_concepto: number;

  @ApiProperty({ example: 55, description: 'Cantidad ejecutada en esta estimación' })
  @IsNumber({}, { message: 'La cantidad ejecutada debe ser numérica.' })
  @IsPositive({ message: 'La cantidad ejecutada debe ser mayor a cero.' })
  cantidad_ejecutada: number;
}

export class CreateEstimacionDto {
  @ApiProperty({ example: 1, description: 'ID de la obra pública' })
  @IsInt({ message: 'El ID de la obra debe ser entero.' })
  @IsPositive({ message: 'El ID de la obra debe ser positivo.' })
  id_obra: number;

  @ApiProperty({ example: '2026-11-01', description: 'Fecha de inicio del periodo (YYYY-MM-DD)' })
  @IsDateString({}, { message: 'La fecha de inicio del periodo debe tener formato YYYY-MM-DD.' })
  @IsNotEmpty()
  periodo_inicio: string;

  @ApiProperty({ example: '2026-11-30', description: 'Fecha de fin del periodo (YYYY-MM-DD)' })
  @IsDateString({}, { message: 'La fecha de fin del periodo debe tener formato YYYY-MM-DD.' })
  @IsNotEmpty()
  periodo_fin: string;

  @ApiPropertyOptional({ example: '2026-11-30', description: 'Fecha de corte de la estimación' })
  @IsOptional()
  @IsDateString()
  fecha_corte?: string;

  @ApiPropertyOptional({ example: 'AD-01', description: 'Número de adéndum o convenio modificatorio' })
  @IsOptional()
  @IsString()
  numero_adendum?: string;

  @ApiPropertyOptional({ example: '2026-11-15', description: 'Fecha de adéndum' })
  @IsOptional()
  @IsDateString()
  fecha_adendum?: string;

  @ApiPropertyOptional({
    example: 0,
    description: 'Retención por atraso de programa (Art. 46 Bis LOPSRM)',
    default: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'La retención por atraso de programa no puede ser negativa.' })
  retencion_atraso_programa?: number;

  @ApiPropertyOptional({
    example: 0,
    description: 'Otras retenciones o deductivas contractuales',
    default: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'Las otras retenciones no pueden ser negativas.' })
  otras_retenciones?: number;

  @ApiPropertyOptional({
    example: false,
    description: 'Indica si es la estimación final / de finiquito (amortiza saldo pendiente de anticipo)',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  es_finiquito?: boolean;

  @ApiPropertyOptional({ description: 'Observaciones técnicas de la estimación' })
  @IsOptional()
  @IsString()
  observaciones?: string;

  @ApiProperty({
    type: [DetalleEstimacionInputDto],
    description: 'Conceptos y cantidades ejecutadas en la estimación',
  })
  @IsArray({ message: 'Debe incluir el listado de conceptos ejecutados.' })
  @ArrayMinSize(1, { message: 'La estimación debe contener al menos un concepto ejecutado.' })
  @ValidateNested({ each: true })
  @Type(() => DetalleEstimacionInputDto)
  detalles: DetalleEstimacionInputDto[];
}
