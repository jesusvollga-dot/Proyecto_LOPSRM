import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsInt,
  IsPositive,
  IsOptional,
  IsIn,
  MaxLength,
  Max,
} from 'class-validator';

export class CreateDocumentoDto {
  @ApiProperty({ example: 1, description: 'ID de la obra a la que pertenece el documento' })
  @IsNotEmpty({ message: 'El ID de la obra es obligatorio.' })
  @IsInt({ message: 'El ID de la obra debe ser un número entero.' })
  @IsPositive({ message: 'El ID de la obra debe ser un valor positivo.' })
  id_obra: number;

  @ApiProperty({
    example: 'Plano_Estructural_Cimentacion_RevB.dwg',
    description: 'Nombre formal del archivo de obra',
  })
  @IsNotEmpty({ message: 'El nombre del documento es obligatorio.' })
  @IsString({ message: 'El nombre del documento debe ser texto.' })
  @MaxLength(255)
  nombre_documento: string;

  @ApiProperty({
    example: 'PLANO_EJECUTIVO',
    description: 'Tipo o clasificación técnica del documento',
  })
  @IsNotEmpty({ message: 'El tipo de documento es obligatorio.' })
  @IsIn(
    [
      'PLANO_EJECUTIVO',
      'BITACORA_OBRA',
      'ESTIMACION_GENERADORES',
      'ACTA_ENTREGA_RECEPCION',
      'LABORATORIO_CALIDAD',
      'FIANZA_GARANTIA',
      'CONVENIO_MODIFICATORIO',
      'REPORTE_FOTOGRAFICO',
      'REPORTE_DIARIO_PDF',
      'OTRO',
    ],
    { message: 'El tipo de documento proporcionado no es válido para el expediente técnico.' },
  )
  tipo_documento: string;

  @ApiProperty({
    example: 'EJECUCION_CONTROL',
    description: 'Fase de la LOPSRM a la que pertenece el documento',
  })
  @IsNotEmpty({ message: 'La fase LOPSRM es obligatoria.' })
  @IsIn(
    [
      'PLANEACION',
      'LICITACION_PROPOSICION',
      'CONTRATACION_GARANTIAS',
      'EJECUCION_CONTROL',
      'CIERRE_FINIQUITO',
    ],
    { message: 'La fase LOPSRM debe ser una de las 5 fases oficiales de la Ley.' },
  )
  fase_lopsrm: string;

  @ApiProperty({ example: 'PDF', description: 'Extensión o formato del archivo' })
  @IsNotEmpty({ message: 'La extensión o formato es obligatoria.' })
  @IsIn(['PDF', 'DWG', 'XLSX', 'DOCX', 'ZIP', 'PNG', 'JPG'], {
    message: 'Formato no permitido. Solo se aceptan: PDF, DWG, XLSX, DOCX, ZIP, PNG, JPG.',
  })
  formato_extension: string;

  @ApiProperty({ example: 2450000, description: 'Tamaño en bytes del archivo (máximo 25 MB)' })
  @IsNotEmpty({ message: 'El tamaño en bytes es obligatorio.' })
  @IsInt({ message: 'El tamaño debe ser un número entero de bytes.' })
  @Max(26214400, { message: 'El archivo excede el tamaño máximo permitido de 25 MB.' })
  tamano_bytes: number;

  @ApiPropertyOptional({ example: '2.45 MB', description: 'Tamaño legible para humanos' })
  @IsOptional()
  @IsString()
  tamano_legible?: string;

  @ApiProperty({
    example: 'https://storage.lopsrm.gob.mx/obras/1/planos/plano_cimentacion.pdf',
    description: 'URL o ruta de almacenamiento del documento',
  })
  @IsNotEmpty({ message: 'La URL o ruta del archivo es obligatoria.' })
  @IsString()
  url_archivo: string;

  @ApiPropertyOptional({
    example: 'Memoria de cálculo y plano de zapatas aisladas validado por el Residente',
    description: 'Descripción técnica del documento',
  })
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ example: '1.0', description: 'Versión del documento' })
  @IsOptional()
  @IsString()
  version?: string;

  @ApiPropertyOptional({
    example: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    description: 'Hash SHA-256 de integridad pericial',
  })
  @IsOptional()
  @IsString()
  hash_integridad?: string;
}
