import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData } from '../../common/interfaces';
import {
  AddListingImageDto,
  CreateListingDto,
  ListingQueryDto,
  MyListingsQueryDto,
  ReorderListingImagesDto,
  SavedListingsQueryDto,
  UpdateListingDto,
} from './dto';
import { ListingsService } from './listings.service';

const uuid = new ParseUUIDPipe();

// JwtAuthGuard and RolesGuard are registered globally in AppModule
@ApiTags('Listings')
@Controller('listings')
export class ListingsController {
  constructor(private readonly listingsService: ListingsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Search approved listings' })
  findAll(@Query() query: ListingQueryDto) {
    return this.listingsService.findAll(query);
  }

  @Get('my/listings')
  @Roles(Role.AGENT, Role.COMPANY)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'List your own listings in every state',
    description:
      'Agents see the listings assigned to them; companies see all of theirs.',
  })
  findMine(
    @Query() query: MyListingsQueryDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.listingsService.findMine(query, user);
  }

  @Get('saved/all')
  @Roles(Role.BUYER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get buyer saved properties' })
  getSavedListings(
    @Query() query: SavedListingsQueryDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.listingsService.getSavedListings(query, user.id);
  }

  @Public()
  @Get(':id')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get listing details',
    description:
      'Approved listings are public. Send a token to also see your own drafts (agent/company) or any listing (admin).',
  })
  findOne(@Param('id', uuid) id: string, @CurrentUser() user?: ActiveUserData) {
    return this.listingsService.findOne(id, user);
  }

  @Post()
  @Roles(Role.AGENT, Role.COMPANY)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create a listing draft (state: DRAFT)' })
  create(@Body() dto: CreateListingDto, @CurrentUser() user: ActiveUserData) {
    return this.listingsService.create(dto, user);
  }

  @Patch(':id')
  @Roles(Role.AGENT, Role.COMPANY)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Update listing details',
    description:
      'Changing price, currency, payment terms or size on an APPROVED listing sends it back to PENDING_REVIEW.',
  })
  update(
    @Param('id', uuid) id: string,
    @Body() dto: UpdateListingDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.listingsService.update(id, dto, user);
  }

  @Post(':id/submit')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.AGENT, Role.COMPANY)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Submit for admin review (DRAFT or REJECTED -> PENDING_REVIEW)',
  })
  submit(@Param('id', uuid) id: string, @CurrentUser() user: ActiveUserData) {
    return this.listingsService.submit(id, user);
  }

  @Delete(':id')
  @Roles(Role.AGENT, Role.COMPANY)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Archive (soft-delete) a listing' })
  remove(@Param('id', uuid) id: string, @CurrentUser() user: ActiveUserData) {
    return this.listingsService.remove(id, user);
  }

  @Post(':id/images')
  @Roles(Role.AGENT, Role.COMPANY)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Add an image to the gallery',
    description: 'Returns the whole gallery in order.',
  })
  addImage(
    @Param('id', uuid) id: string,
    @Body() dto: AddListingImageDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.listingsService.addImage(id, dto, user);
  }

  @Patch(':id/images/reorder')
  @Roles(Role.AGENT, Role.COMPANY)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Reorder gallery images',
    description: 'Returns the whole gallery in its new order.',
  })
  reorderImages(
    @Param('id', uuid) id: string,
    @Body() dto: ReorderListingImagesDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.listingsService.reorderImages(id, dto, user);
  }

  @Delete(':id/images/:imageId')
  @Roles(Role.AGENT, Role.COMPANY)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Remove an image from the gallery',
    description: 'Returns the remaining gallery in order.',
  })
  removeImage(
    @Param('id', uuid) id: string,
    @Param('imageId', uuid) imageId: string,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.listingsService.removeImage(id, imageId, user);
  }

  @Post(':id/view')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.BUYER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Log property view',
    description: 'Records an ActivityEvent (VIEW) for personalized scoring.',
  })
  logView(@Param('id', uuid) id: string, @CurrentUser() user: ActiveUserData) {
    return this.listingsService.logView(id, user.id);
  }

  @Post(':id/save')
  @Roles(Role.BUYER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Save / bookmark listing',
    description: 'Creates a SavedListing and ActivityEvent (SAVE).',
  })
  saveListing(
    @Param('id', uuid) id: string,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.listingsService.saveListing(id, user.id);
  }

  @Delete(':id/save')
  @Roles(Role.BUYER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Remove saved listing',
    description: 'Deletes SavedListing and records ActivityEvent (UNSAVE).',
  })
  unsaveListing(
    @Param('id', uuid) id: string,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.listingsService.unsaveListing(id, user.id);
  }
}
