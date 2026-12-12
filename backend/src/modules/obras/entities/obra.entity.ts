import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
  type Relation,
} from 'typeorm';
import type { AsignacionObra } from './asignacion-obra.entity.js';

@Entity('obras')
export class Obra {
  @PrimaryGeneratedColumn({ name: 'id_obra' })
  id_obra: number;

  @Column({ name: 'clave_obra', type: 'varchar', length: 50, unique: true })
  clave_obra: string;

  @Column({ name: 'nombre_obra', type: 'varchar', length: 255 })
  nombre_obra: string;

  @Column({ name: 'numero_contrato', type: 'varchar', length: 100, unique: true })
  numero_contrato: string;

  @Column({ name: 'fecha_contrato', type: 'date', nullable: true })
  fecha_contrato?: string | null;

  @Column({ name: 'dependencia_convocante', type: 'varchar', length: 255, nullable: true, default: 'DIRECCIÓN GENERAL DE OBRAS PÚBLICAS' })
  dependencia_convocante?: string | null;

  @Column({ name: 'razon_social_contratista', type: 'varchar', length: 255, nullable: true })
  razon_social_contratista?: string | null;

  @Column({ name: 'rfc_contratista', type: 'varchar', length: 20, nullable: true })
  rfc_contratista?: string | null;

  @Column({ name: 'registro_iva_contratista', type: 'varchar', length: 60, nullable: true })
  registro_iva_contratista?: string | null;

  @Column({ name: 'registro_cmic_contratista', type: 'varchar', length: 60, nullable: true })
  registro_cmic_contratista?: string | null;

  @Column({ name: 'registro_padron_contratista', type: 'varchar', length: 60, nullable: true })
  registro_padron_contratista?: string | null;

  @Column({ name: 'lugar_obra', type: 'varchar', length: 255, nullable: true })
  lugar_obra?: string | null;

  @Column({ name: 'fianza_cumplimiento_num', type: 'varchar', length: 80, nullable: true })
  fianza_cumplimiento_num?: string | null;

  @Column({ name: 'fianza_cumplimiento_fecha', type: 'date', nullable: true })
  fianza_cumplimiento_fecha?: string | null;

  @Column({ name: 'fianza_anticipo_num', type: 'varchar', length: 80, nullable: true })
  fianza_anticipo_num?: string | null;

  @Column({ name: 'fianza_anticipo_fecha', type: 'date', nullable: true })
  fianza_anticipo_fecha?: string | null;

  @Column({ name: 'fianza_vicios_ocultos_num', type: 'varchar', length: 80, nullable: true })
  fianza_vicios_ocultos_num?: string | null;

  @Column({ name: 'fianza_vicios_ocultos_fecha', type: 'date', nullable: true })
  fianza_vicios_ocultos_fecha?: string | null;

  @Column({ name: 'presupuesto_autorizado', type: 'numeric', precision: 14, scale: 2 })
  presupuesto_autorizado: number;

  @Column({ name: 'porcentaje_anticipo', type: 'numeric', precision: 5, scale: 2, default: 30.0 })
  porcentaje_anticipo: number;

  @Column({ name: 'fecha_inicio_programada', type: 'date' })
  fecha_inicio_programada: string;

  @Column({ name: 'fecha_termino_programada', type: 'date' })
  fecha_termino_programada: string;

  @Column({ name: 'estatus', type: 'varchar', length: 30, default: 'EN_EJECUCION' })
  estatus: string;

  @Column({ name: 'activo', type: 'boolean', default: true })
  activo: boolean;

  @CreateDateColumn({ name: 'fecha_creacion', type: 'timestamptz' })
  fecha_creacion: Date;

  @OneToMany('AsignacionObra', 'obra')
  asignaciones: Relation<AsignacionObra[]>;
}
