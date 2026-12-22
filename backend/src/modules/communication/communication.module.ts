import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DB_CONNECTIONS } from 'src/common/database/database.constants';
import { mongoConnection } from 'src/common/database/database.utils';
import { PostController } from './controllers/post.controller';
import { PostService } from './services/post.service';
import { PostRepository } from './repositories/post.repository';
import { Post, PostSchema } from './schemas/post.schemas';

@Module({
  imports: [
    mongoConnection(DB_CONNECTIONS.communication, 'POST_DB_URI'),
    MongooseModule.forFeature(
      [{ name: Post.name, schema: PostSchema }],
      DB_CONNECTIONS.communication,
    ),
  ],
  controllers: [PostController],
  providers: [PostService, PostRepository],
})
export class CommunicationModule {}
