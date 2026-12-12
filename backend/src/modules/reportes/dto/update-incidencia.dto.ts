import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsIn, IsOptional, IsString } from 'class-validator';

export class UpdateIncidenciaDto {
  @ApiPropertyOptional({ example: 'Solucionado', enum: ['Pendiente', 'Solucionado'] })
  @IsOptional()
  @IsIn(['Pendiente', 'Solucionado'], { message: 'El estatus debe ser Pendiente o Solucionado' })
  estatus?: string;

  @ApiPropertyOptional({ example: '2026-11-20' })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha de solución debe tener formato YYYY-MM-DD' })
  fecha_solucion?: string;

  @ApiPropertyOptional({ example: 'Se concluyó la reubicación de la línea hidráulica' })
  @IsOptional()
  @IsString()
  acciones_a_seguir?: string;
}
