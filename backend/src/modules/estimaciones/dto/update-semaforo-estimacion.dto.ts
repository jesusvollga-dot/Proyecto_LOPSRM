import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class UpdateSemaforoEstimacionDto {
  @ApiProperty({
    example: 'VERDE',
    enum: ['AMARILLO', 'NARANJA', 'VERDE', 'ROJO'],
    description: 'Nuevo estatus en el flujo semáforo (Art. 54 LOPSRM)',
  })
  @IsIn(['AMARILLO', 'NARANJA', 'VERDE', 'ROJO'], {
    message: 'El estatus semáforo debe ser AMARILLO, NARANJA, VERDE o ROJO.',
  })
  estatus_semaforo: 'AMARILLO' | 'NARANJA' | 'VERDE' | 'ROJO';

  @ApiPropertyOptional({ description: 'Motivo de rechazo cuando estatus_semaforo es ROJO' })
  @IsOptional()
  @IsString()
  motivo_rechazo?: string;

  @ApiPropertyOptional({
    description: 'Ajuste de retención por atraso de programa aplicable en validación',
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  retencion_atraso_programa?: number;
}
