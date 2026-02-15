import { Test, TestingModule } from '@nestjs/testing';
import { DepartmentsController } from './departement.controller';
import { DepartmentsService } from './departement.service';

describe('DepartementController', () => {
  let controller: DepartmentsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DepartmentsController],
      providers: [DepartmentsService],
    }).compile();

    controller = module.get<DepartmentsController>(DepartmentsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
