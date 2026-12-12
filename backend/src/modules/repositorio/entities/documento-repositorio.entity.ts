import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  type Relation,
} from 'typeorm';
import type { Obra } from '../../obras/entities/obra.entity.js';
import type { User } from '../../users/entities/user.entity.js';

@Entity('documentos_repositorio')
export class DocumentoRepositorio {
  @PrimaryGeneratedColumn({ name: 'id_documento' })
  id_documento: number;

  @Column({ name: 'id_obra', type: 'int' })
  id_obra: number;

  @ManyToOne('Obra', { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'id_obra' })
  obra: Relation<Obra>;

  @Column({ name: 'id_usuario_sube', type: 'int' })
  id_usuario_sube: number;

  @ManyToOne('User', { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'id_usuario_sube' })
  usuario_sube: Relation<User>;

  @Column({ name: 'nombre_documento', type: 'varchar', length: 255 })
  nombre_documento: string;

  @Column({ name: 'tipo_documento', type: 'varchar', length: 100 })
  tipo_documento: string;

  @Column({ name: 'fase_lopsrm', type: 'varchar', length: 50 })
  fase_lopsrm: string;

  @Column({ name: 'formato_extension', type: 'varchar', length: 20 })
  formato_extension: string;

  @Column({ name: 'tamano_bytes', type: 'bigint' })
  tamano_bytes: number;

  @Column({ name: 'tamano_legible', type: 'varchar', length: 30 })
  tamano_legible: string;

  @Column({ name: 'url_archivo', type: 'varchar', length: 500 })
  url_archivo: string;

  @Column({ name: 'descripcion', type: 'text', nullable: true })
  descripcion: string | null;

  @Column({ name: 'version', type: 'varchar', length: 20, default: '1.0' })
  version: string;

  @Column({ name: 'hash_integridad', type: 'varchar', length: 64 })
  hash_integridad: string;

  @Column({ name: 'estatus_revision', type: 'varchar', length: 30, default: 'PENDIENTE' })
  estatus_revision: string;

  @Column({ name: 'observaciones_revision', type: 'text', nullable: true })
  observaciones_revision: string | null;

  @CreateDateColumn({ name: 'fecha_subida', type: 'timestamp with time zone' })
  fecha_subida: Date;

  @Column({ name: 'activo', type: 'boolean', default: true })
  activo: boolean;
}
