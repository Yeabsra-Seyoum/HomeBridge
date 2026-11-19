import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ListingsService } from './listings.service';
import { CreateListingDto, UpdateListingDto, ListingQueryDto } from './dto';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData } from '../../common/interfaces';

@ApiTags('Listings')
@Controller('listings')
export class ListingsController {
  constructor(private readonly listingsService: ListingsService) {}

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.AGENT, Role.COMPANY_ADMIN, Role.SYSTEM_ADMIN)
  @ApiOperation({
    summary: 'Create new property listing (Agents and Companies)',
  })
  create(
    @Body() createListingDto: CreateListingDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.listingsService.create(createListingDto, user);
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'Search and filter active property listings' })
  findAll(@Query() query: ListingQueryDto) {
    return this.listingsService.findAll(query);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get property listing details by ID' })
  findOne(@Param('id') id: string) {
    return this.listingsService.findOne(id);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.AGENT, Role.COMPANY_ADMIN, Role.SYSTEM_ADMIN)
  @ApiOperation({ summary: 'Update listing details' })
  update(
    @Param('id') id: string,
    @Body() updateListingDto: UpdateListingDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.listingsService.update(id, updateListingDto, user);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.AGENT, Role.COMPANY_ADMIN, Role.SYSTEM_ADMIN)
  @ApiOperation({ summary: 'Remove property listing' })
  remove(@Param('id') id: string, @CurrentUser() user: ActiveUserData) {
    return this.listingsService.remove(id, user);
  }
}
