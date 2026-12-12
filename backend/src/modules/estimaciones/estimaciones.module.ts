import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EstimacionesController } from './estimaciones.controller.js';
import { EstimacionesService } from './estimaciones.service.js';
import { Estimacion } from './entities/estimacion.entity.js';
import { DetalleEstimacion } from './entities/detalle-estimacion.entity.js';
import { FiniquitoObra } from './entities/finiquito-obra.entity.js';
import { Obra } from '../obras/entities/obra.entity.js';
import { Catalogo } from '../catalogos/entities/catalogo.entity.js';
import { Concepto } from '../catalogos/entities/concepto.entity.js';
import { Convenio } from '../catalogos/entities/convenio.entity.js';
import { ReporteDiario } from '../reportes/entities/reporte-diario.entity.js';
import { User } from '../users/entities/user.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Estimacion,
      DetalleEstimacion,
      FiniquitoObra,
      Obra,
      Catalogo,
      Concepto,
      Convenio,
      ReporteDiario,
      User,
    ]),
  ],
  controllers: [EstimacionesController],
  providers: [EstimacionesService],
  exports: [EstimacionesService],
})
export class EstimacionesModule {}
