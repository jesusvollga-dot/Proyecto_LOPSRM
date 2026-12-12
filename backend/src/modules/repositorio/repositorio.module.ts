import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RepositorioService } from './repositorio.service.js';
import { RepositorioController } from './repositorio.controller.js';
import { DocumentoRepositorio } from './entities/documento-repositorio.entity.js';
import { Obra } from '../obras/entities/obra.entity.js';
import { User } from '../users/entities/user.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([DocumentoRepositorio, Obra, User])],
  controllers: [RepositorioController],
  providers: [RepositorioService],
  exports: [RepositorioService],
})
export class RepositorioModule {}
