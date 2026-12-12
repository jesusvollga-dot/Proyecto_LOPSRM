import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
  type Relation,
} from 'typeorm';
import type { Obra } from '../../obras/entities/obra.entity.js';
import type { User } from '../../users/entities/user.entity.js';
import type { DetalleEstimacion } from './detalle-estimacion.entity.js';

@Entity('estimaciones')
export class Estimacion {
  @PrimaryGeneratedColumn({ name: 'id_estimacion' })
  id_estimacion: number;

  @Column({ name: 'id_obra', type: 'int' })
  id_obra: number;

  @ManyToOne('Obra', { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'id_obra' })
  obra: Relation<Obra>;

  @Column({ name: 'id_superintendente', type: 'int' })
  id_superintendente: number;

  @ManyToOne('User', { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'id_superintendente' })
  superintendente: Relation<User>;

  @Column({ name: 'numero_estimacion', type: 'int' })
  numero_estimacion: number;

  @Column({ name: 'periodo_inicio', type: 'date' })
  periodo_inicio: string;

  @Column({ name: 'periodo_fin', type: 'date' })
  periodo_fin: string;

  @Column({ name: 'fecha_corte', type: 'date', nullable: true })
  fecha_corte: string | null;

  @Column({ name: 'numero_adendum', type: 'varchar', length: 80, nullable: true })
  numero_adendum: string | null;

  @Column({ name: 'fecha_adendum', type: 'date', nullable: true })
  fecha_adendum: string | null;

  @Column({ name: 'importe_bruto', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  importe_bruto: number;

  @Column({ name: 'amortizacion_anticipo', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  amortizacion_anticipo: number;

  @Column({ name: 'subtotal', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  subtotal: number;

  @Column({ name: 'iva', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  iva: number;

  @Column({ name: 'retencion_5_al_millar', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  retencion_5_al_millar: number;

  @Column({ name: 'retencion_atraso_programa', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  retencion_atraso_programa: number;

  @Column({ name: 'otras_retenciones', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  otras_retenciones: number;

  @Column({ name: 'total_a_pagar', type: 'numeric', precision: 14, scale: 2, default: 0.0 })
  total_a_pagar: number;

  @Column({ name: 'es_finiquito', type: 'boolean', default: false })
  es_finiquito: boolean;

  @Column({ name: 'observaciones', type: 'text', nullable: true })
  observaciones: string | null;

  @Column({ name: 'estatus_semaforo', type: 'varchar', length: 30, default: 'AMARILLO' })
  estatus_semaforo: 'AMARILLO' | 'NARANJA' | 'VERDE' | 'ROJO';

  @Column({ name: 'motivo_rechazo', type: 'text', nullable: true })
  motivo_rechazo: string | null;

  @CreateDateColumn({ name: 'fecha_envio', type: 'timestamptz' })
  fecha_envio: Date;

  @Column({ name: 'fecha_limite_15_dias', type: 'timestamptz', nullable: true })
  fecha_limite_15_dias: Date | null;

  @Column({ name: 'fecha_autorizacion_final', type: 'timestamptz', nullable: true })
  fecha_autorizacion_final: Date | null;

  @Column({ name: 'activo', type: 'boolean', default: true })
  activo: boolean;

  @OneToMany('DetalleEstimacion', 'estimacion', { cascade: true })
  detalles: Relation<DetalleEstimacion[]>;
}
