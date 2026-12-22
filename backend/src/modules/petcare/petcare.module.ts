import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DB_CONNECTIONS } from 'src/common/database/database.constants';
import { mongoConnection } from 'src/common/database/database.utils';
import { PetController } from './controllers/pet.controller';
import { PetService } from './services/pet.service';
import { IdentifyService } from './services/identification.service';
import { PetRepository } from './repositories/pet.repository';
import { IdentificationRepository } from './repositories/identification.repositories';
import { Pet, PetSchema } from './schemas/pet.schema';
import {
  Identification,
  IdentificationSchema,
} from './schemas/identification.schema';

@Module({
  imports: [
    mongoConnection(DB_CONNECTIONS.petcare, 'PET_DB_URI'),
    MongooseModule.forFeature(
      [
        { name: Pet.name, schema: PetSchema },
        { name: Identification.name, schema: IdentificationSchema },
      ],
      DB_CONNECTIONS.petcare,
    ),
  ],
  controllers: [PetController],
  providers: [
    PetService,
    PetRepository,
    IdentifyService,
    IdentificationRepository,
  ],
})
export class PetcareModule {}
