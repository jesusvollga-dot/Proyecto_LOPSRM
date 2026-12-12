import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString } from 'class-validator';

export class UpdateArranqueObraDto {
  @ApiPropertyOptional({ description: 'Fecha formal de firma del contrato (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha de contrato debe tener formato YYYY-MM-DD' })
  fecha_contrato?: string;

  @ApiPropertyOptional({ description: 'Dependencia o entidad convocante' })
  @IsOptional()
  @IsString()
  dependencia_convocante?: string;

  @ApiPropertyOptional({ description: 'Ubicación o lugar de ejecución de la obra' })
  @IsOptional()
  @IsString()
  lugar_obra?: string;

  @ApiPropertyOptional({ description: 'Razón social del contratista adjudicado' })
  @IsOptional()
  @IsString()
  razon_social_contratista?: string;

  @ApiPropertyOptional({ description: 'RFC del contratista' })
  @IsOptional()
  @IsString()
  rfc_contratista?: string;

  @ApiPropertyOptional({ description: 'Número de registro de I.V.A.' })
  @IsOptional()
  @IsString()
  registro_iva_contratista?: string;

  @ApiPropertyOptional({ description: 'Número de registro C.M.I.C.' })
  @IsOptional()
  @IsString()
  registro_cmic_contratista?: string;

  @ApiPropertyOptional({ description: 'Número de registro en padrón institucional' })
  @IsOptional()
  @IsString()
  registro_padron_contratista?: string;

  @ApiPropertyOptional({ description: 'Número de fianza de cumplimiento (10% Art. 48 LOPSRM)' })
  @IsOptional()
  @IsString()
  fianza_cumplimiento_num?: string;

  @ApiPropertyOptional({ description: 'Fecha de fianza de cumplimiento (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha de fianza de cumplimiento debe tener formato YYYY-MM-DD' })
  fianza_cumplimiento_fecha?: string;

  @ApiPropertyOptional({ description: 'Número de fianza de anticipo (100% Art. 48 LOPSRM)' })
  @IsOptional()
  @IsString()
  fianza_anticipo_num?: string;

  @ApiPropertyOptional({ description: 'Fecha de fianza de anticipo (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha de fianza de anticipo debe tener formato YYYY-MM-DD' })
  fianza_anticipo_fecha?: string;
}
