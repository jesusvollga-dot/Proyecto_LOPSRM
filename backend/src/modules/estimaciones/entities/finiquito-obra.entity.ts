import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  type Relation,
} from 'typeorm';
import type { Obra } from '../../obras/entities/obra.entity.js';
import type { User } from '../../users/entities/user.entity.js';

@Entity('finiquitos_obra')
export class FiniquitoObra {
  @PrimaryGeneratedColumn({ name: 'id_finiquito' })
  id_finiquito: number;

  @Column({ name: 'id_obra', type: 'int' })
  id_obra: number;

  @ManyToOne('Obra', { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'id_obra' })
  obra: Relation<Obra>;

  @Column({ name: 'id_residente', type: 'int' })
  id_residente: number;

  @ManyToOne('User', { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'id_residente' })
  residente: Relation<User>;

  @Column({ name: 'folio_finiquito', type: 'varchar', length: 60, unique: true })
  folio_finiquito: string;

  @Column({ name: 'fecha_finiquito', type: 'date' })
  fecha_finiquito: string;

  @Column({ name: 'fecha_recepcion_fisica', type: 'date', nullable: true })
  fecha_recepcion_fisica: string | null;

  @Column({ name: 'monto_contrato_original', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  monto_contrato_original: number;

  @Column({ name: 'monto_convenios', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  monto_convenios: number;

  @Column({ name: 'monto_total_autorizado', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  monto_total_autorizado: number;

  @Column({ name: 'monto_total_estimado', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  monto_total_estimado: number;

  @Column({ name: 'anticipo_otorgado', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  anticipo_otorgado: number;

  @Column({ name: 'anticipo_amortizado', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  anticipo_amortizado: number;

  @Column({ name: 'saldo_anticipo_por_amortizar', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  saldo_anticipo_por_amortizar: number;

  @Column({ name: 'retencion_5_al_millar_acumulada', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  retencion_5_al_millar_acumulada: number;

  @Column({ name: 'retenciones_atraso_acumuladas', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  retenciones_atraso_acumuladas: number;

  @Column({ name: 'deductivas_penalizaciones', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  deductivas_penalizaciones: number;

  @Column({ name: 'iva_acumulado', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  iva_acumulado: number;

  @Column({ name: 'total_neto_pagado', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  total_neto_pagado: number;

  @Column({ name: 'saldo_final_liquidacion', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  saldo_final_liquidacion: number;

  @Column({ name: 'avance_fisico_final', type: 'numeric', precision: 6, scale: 2, default: 0.0 })
  avance_fisico_final: number;

  @Column({ name: 'avance_financiero_final', type: 'numeric', precision: 6, scale: 2, default: 0.0 })
  avance_financiero_final: number;

  @Column({
    name: 'estatus_fianza_cumplimiento',
    type: 'varchar',
    length: 40,
    default: 'LIBERABLE_CONTRA_VICIOS_OCULTOS',
  })
  estatus_fianza_cumplimiento: string;

  @Column({
    name: 'estatus_fianza_anticipo',
    type: 'varchar',
    length: 40,
    default: 'AMORTIZADA_TOTALMENTE',
  })
  estatus_fianza_anticipo: string;

  @Column({
    name: 'estatus_fianza_vicios_ocultos',
    type: 'varchar',
    length: 40,
    default: 'PENDIENTE',
  })
  estatus_fianza_vicios_ocultos: string;

  @Column({ name: 'monto_fianza_vicios_ocultos', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  monto_fianza_vicios_ocultos: number;

  @Column({ name: 'observaciones', type: 'text', nullable: true })
  observaciones: string | null;

  @Column({ name: 'estatus', type: 'varchar', length: 30, default: 'PRECALCULO' })
  estatus: 'PRECALCULO' | 'FORMALIZADO';

  @CreateDateColumn({ name: 'fecha_creacion', type: 'timestamptz' })
  fecha_creacion: Date;

  @Column({ name: 'activo', type: 'boolean', default: true })
  activo: boolean;
}
