import { Test, TestingModule } from '@nestjs/testing';
import { AnnouncementsController } from './announcement.controller';
import { AnnouncementsService } from './announcement.service';

describe('AnnouncementController', () => {
  let controller: AnnouncementsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AnnouncementsController],
      providers: [AnnouncementsService],
    }).compile();

    controller = module.get<AnnouncementsController>(AnnouncementsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
