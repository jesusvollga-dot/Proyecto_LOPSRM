import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  type Relation,
} from 'typeorm';
import type { Estimacion } from './estimacion.entity.js';
import type { Concepto } from '../../catalogos/entities/concepto.entity.js';

@Entity('detalle_estimaciones')
export class DetalleEstimacion {
  @PrimaryGeneratedColumn({ name: 'id_detalle' })
  id_detalle: number;

  @Column({ name: 'id_estimacion', type: 'int' })
  id_estimacion: number;

  @ManyToOne('Estimacion', 'detalles', { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'id_estimacion' })
  estimacion: Relation<Estimacion>;

  @Column({ name: 'id_concepto', type: 'int' })
  id_concepto: number;

  @ManyToOne('Concepto', { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'id_concepto' })
  concepto: Relation<Concepto>;

  @Column({ name: 'cantidad_ejecutada', type: 'numeric', precision: 14, scale: 2 })
  cantidad_ejecutada: number;

  @Column({ name: 'precio_unitario', type: 'numeric', precision: 14, scale: 2 })
  precio_unitario: number;

  @Column({
    name: 'importe_acumulado',
    type: 'numeric',
    precision: 14,
    scale: 2,
    insert: false,
    update: false,
  })
  importe_acumulado: number;
}
