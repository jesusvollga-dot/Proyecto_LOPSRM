import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsIn } from 'class-validator';

export class UpdateDocumentoDto {
  @ApiPropertyOptional({
    example: 'APROBADO',
    enum: ['PENDIENTE', 'REVISADO_SUPERINTENDENTE', 'APROBADO', 'RECHAZADO', 'INTEGRADO'],
    description: 'Estatus de revisión técnica del documento',
  })
  @IsOptional()
  @IsIn(['PENDIENTE', 'REVISADO_SUPERINTENDENTE', 'APROBADO', 'RECHAZADO', 'INTEGRADO'], {
    message: 'El estatus de revisión no es válido.',
  })
  estatus_revision?: string;

  @ApiPropertyOptional({
    example: 'Validado con sello del Residente de Obra en apego al Art. 112 RLOPSRM',
    description: 'Observaciones de revisión técnica',
  })
  @IsOptional()
  @IsString()
  observaciones_revision?: string;
}
