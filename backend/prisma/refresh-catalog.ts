import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { industriesDetail } from '../../frontend/src/lib/industriesDetail';
import { servicesDetail } from '../../frontend/src/lib/servicesDetail';

const prisma = new PrismaClient();

(async () => {
  const force = process.argv.includes('--force');
  const edited = await prisma.activityLog.count({
    where: { action: { in: ['service.updated', 'industry.updated'] } },
  });
  if (edited > 0 && !force) {
    console.error('Services or industries were already edited in the admin area. Nothing changed.');
    console.error('Add --force only if you really want to overwrite those edits.');
    process.exit(1);
  }

  for (const item of servicesDetail) {
    const result = await prisma.service.updateMany({
      where: { slug: item.slug },
      data: { summary: item.description, description: `${item.includes.join(', ')}.`, benefits: item.benefits },
    });
    console.log(`service ${item.slug}: ${result.count}`);
  }

  for (const item of industriesDetail) {
    const result = await prisma.industry.updateMany({
      where: { slug: item.slug },
      data: {
        introduction: item.introduction,
        suitableCategories: item.creatorCategories,
        campaignTypes: item.campaignTypes,
        opportunities: item.opportunities,
      },
    });
    console.log(`industry ${item.slug}: ${result.count}`);
  }

  await prisma.$disconnect();
})();