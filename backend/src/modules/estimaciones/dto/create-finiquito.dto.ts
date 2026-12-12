import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateFiniquitoDto {
  @ApiPropertyOptional({ example: '2026-12-10', description: 'Fecha de elaboración del finiquito' })
  @IsOptional()
  @IsDateString()
  fecha_finiquito?: string;

  @ApiPropertyOptional({ example: '2026-12-05', description: 'Fecha del acta de recepción física' })
  @IsOptional()
  @IsDateString()
  fecha_recepcion_fisica?: string;

  @ApiPropertyOptional({ example: 0, description: 'Deductivas o penalizaciones adicionales de cierre' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  deductivas_penalizaciones?: number;

  @ApiPropertyOptional({
    example: 'CONSTITUIDA_10_PORCIENTO',
    enum: ['PENDIENTE', 'CONSTITUIDA_10_PORCIENTO', 'VENCIDA'],
    description: 'Estado de la fianza de vicios ocultos (Art. 66 LOPSRM)',
  })
  @IsOptional()
  @IsIn(['PENDIENTE', 'CONSTITUIDA_10_PORCIENTO', 'VENCIDA'])
  estatus_fianza_vicios_ocultos?: string;

  @ApiPropertyOptional({ description: 'Número de póliza de fianza de vicios ocultos' })
  @IsOptional()
  @IsString()
  fianza_vicios_ocultos_num?: string;

  @ApiPropertyOptional({ description: 'Observaciones jurídicas y técnicas de cierre' })
  @IsOptional()
  @IsString()
  observaciones?: string;
}
