import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsNumber, IsOptional, IsPositive, Min } from 'class-validator';

export class PrecalculoRetencionesDto {
  @ApiProperty({ example: 1, description: 'ID de la obra pública' })
  @IsInt()
  @IsPositive()
  id_obra: number;

  @ApiProperty({ example: 4830000, description: 'Importe bruto estimado sin I.V.A.' })
  @IsNumber()
  @Min(0)
  importe_bruto: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  es_finiquito?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  retencion_atraso_programa?: number;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  otras_retenciones?: number;
}
