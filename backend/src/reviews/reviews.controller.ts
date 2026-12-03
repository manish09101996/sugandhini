import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { AuthUserPayload, CurrentUser } from '../common/decorators/current-user.decorator';
import { Public, Roles } from '../common/decorators/roles.decorator';
import { CreateReviewDto, ModerateReviewDto } from './dto/reviews.dto';
import { ReviewsService } from './reviews.service';

@ApiTags('Reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Public()
  @Get('highlights')
  @ApiOperation({ summary: 'Get featured verified customer reviews for homepage' })
  getHighlights() {
    return this.reviewsService.getPublicHighlights();
  }

  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: 'Submit or update a customer product review' })
  create(@CurrentUser() user: AuthUserPayload, @Body() dto: CreateReviewDto) {
    return this.reviewsService.upsertReview(user.sub, dto);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Get('admin')
  @ApiOperation({ summary: 'List all reviews for moderation (Admin)' })
  getAllAdmin() {
    return this.reviewsService.getAllAdmin();
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Patch(':id/moderate')
  @ApiOperation({ summary: 'Approve or hide a review (Admin)' })
  moderate(@Param('id') id: string, @Body() dto: ModerateReviewDto) {
    return this.reviewsService.moderate(id, dto.isApproved);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Delete(':id')
  @ApiOperation({ summary: 'Delete a review (Admin)' })
  remove(@Param('id') id: string) {
    return this.reviewsService.remove(id);
  }
}
