import { Module } from '@nestjs/common';
import { CommandModule as NestjsCommandModule } from 'nestjs-command';
import { SlotMachineService } from '../../modules/game-engine/application/services/slot-machine.service';
import { SlotSimulationCommand } from './slot-simulation.command';
import { PrismaModule } from '../../infrastructure/database/prisma/prisma.module';
import { RtpTunerCommand } from './rtp-tuner.command';

@Module({
  imports: [NestjsCommandModule, PrismaModule],
  providers: [
    SlotSimulationCommand,
    RtpTunerCommand, // Adicione o novo comando aqui
    SlotMachineService, // O comando precisa do serviço de lógica
  ],
})
export class CommandModule {}
