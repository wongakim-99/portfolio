import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FeedModule } from '../feed/index.js';
import { IdentityModule } from '../identity/index.js';
import { BlogAccessService } from './application/blog-access.service.js';
import { BlogCommentsService } from './application/blog-comments.service.js';
import { BlogCalendarService } from './application/blog-calendar.service.js';
import { BlogDraftsService } from './application/blog-drafts.service.js';
import { BlogImagesService } from './application/blog-images.service.js';
import { BlogPostsService } from './application/blog-posts.service.js';
import { BlogRoomsService } from './application/blog-rooms.service.js';
import { ProofGradingService } from './application/proof-grading.service.js';
import { ReaderAccess } from './application/reader-access.js';
import {
  AccessRequestRepository, BlogCommentRepository, BlogDraftRepository, BlogImageRepository, BlogNotifier, BlogPostRepository, BlogReadRepository, BlogRoomRepository,
  GrantRepository,
  ProofGrader, ProofUsageRepository, RoomClassifier, WritingLogRepository,
} from './domain/blog.ports.js';
import { MailBlogNotifier } from './infrastructure/mail-blog-notifier.js';
import { OpenAiProofGrader } from './infrastructure/openai-proof-grader.js';
import { OpenAiRoomClassifier } from './infrastructure/openai-room-classifier.js';
import {
  BlogAccessRequest, BlogAccessRequestSchema, BlogComment, BlogCommentSchema, BlogDraft, BlogDraftSchema, BlogGrant, BlogGrantSchema, BlogImage, BlogImageSchema, BlogPost,
  BlogPostSchema, BlogProofUsage, BlogProofUsageSchema, BlogRead, BlogReadSchema, BlogRoom, BlogRoomSchema, BlogWritingDay, BlogWritingDaySchema,
} from './infrastructure/persistence/blog.schemas.js';
import {
  MongoAccessRequestRepository, MongoBlogCommentRepository, MongoBlogDraftRepository, MongoBlogImageRepository, MongoBlogPostRepository, MongoBlogReadRepository, MongoBlogRoomRepository,
  MongoGrantRepository, MongoProofUsageRepository, MongoWritingLogRepository,
} from './infrastructure/persistence/mongo-blog.repositories.js';
import { BlogAdminController } from './presentation/blog-admin.controller.js';
import { BlogCommentsController } from './presentation/blog-comments.controller.js';
import { BlogController } from './presentation/blog.controller.js';

// 블로그 영역 (gawon-log): 주인장 글과 임시 글, 사진, 방, 공개 범위, 열람 요청과 허락, 잠긴 글의 증명 채점, 책상 달력, 글별 조회수, 댓글
@Module({
  imports: [IdentityModule, FeedModule, MongooseModule.forFeature([
    { name: BlogPost.name, schema: BlogPostSchema },
    { name: BlogAccessRequest.name, schema: BlogAccessRequestSchema },
    { name: BlogGrant.name, schema: BlogGrantSchema },
    { name: BlogImage.name, schema: BlogImageSchema },
    { name: BlogProofUsage.name, schema: BlogProofUsageSchema },
    { name: BlogRoom.name, schema: BlogRoomSchema },
    { name: BlogDraft.name, schema: BlogDraftSchema },
    { name: BlogWritingDay.name, schema: BlogWritingDaySchema },
    { name: BlogRead.name, schema: BlogReadSchema },
    { name: BlogComment.name, schema: BlogCommentSchema },
  ])],
  controllers: [BlogController, BlogAdminController, BlogCommentsController],
  providers: [
    BlogPostsService, BlogCommentsService, BlogDraftsService, BlogCalendarService, BlogAccessService, BlogImagesService, BlogRoomsService, ReaderAccess, ProofGradingService,
    { provide: BlogPostRepository, useClass: MongoBlogPostRepository },
    { provide: AccessRequestRepository, useClass: MongoAccessRequestRepository },
    { provide: GrantRepository, useClass: MongoGrantRepository },
    { provide: BlogImageRepository, useClass: MongoBlogImageRepository },
    { provide: BlogNotifier, useClass: MailBlogNotifier },
    { provide: ProofGrader, useClass: OpenAiProofGrader },
    { provide: ProofUsageRepository, useClass: MongoProofUsageRepository },
    { provide: BlogRoomRepository, useClass: MongoBlogRoomRepository },
    { provide: RoomClassifier, useClass: OpenAiRoomClassifier },
    { provide: BlogDraftRepository, useClass: MongoBlogDraftRepository },
    { provide: WritingLogRepository, useClass: MongoWritingLogRepository },
    { provide: BlogReadRepository, useClass: MongoBlogReadRepository },
    { provide: BlogCommentRepository, useClass: MongoBlogCommentRepository },
  ],
})
export class BlogModule {}
