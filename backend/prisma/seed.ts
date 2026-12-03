import { DiscountType, OrderStatus, PaymentMethod, PaymentStatus, PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Sugandhini Spices database...');

  // 1. Store Settings
  await prisma.storeSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      storeName: 'Sugandhini Spices',
      tagline: 'Pure Flavours, Naturally Yours.',
      announcementText:
        'Complimentary Pan-India Shipping on orders above ₹799 • Use code PURE10 for 10% off your first spice box',
      announcementActive: true,
      supportEmail: 'care@sugandhinispices.com',
      supportPhone: '+91 98765 43210',
      businessAddress: '42 Spice Heritage Lane, Unjha, Gujarat 384170, India',
      gstNumber: '24AABCS1429B1Z5',
      taxRatePercent: 5,
      shippingFlatRate: 69,
      freeShippingThreshold: 799,
      codEnabled: true,
      codFee: 30,
      instagramUrl: 'https://instagram.com/sugandhinispices',
      facebookUrl: 'https://facebook.com/sugandhinispices',
    },
  });

  // 2. Users (Admin & Sample Customer)
  const adminPasswordHash = await bcrypt.hash('Admin@123456', 12);
  const customerPasswordHash = await bcrypt.hash('Customer@123456', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@sugandhinispices.com' },
    update: {},
    create: {
      name: 'Sugandhini Admin',
      email: 'admin@sugandhinispices.com',
      phone: '+91 98765 43210',
      passwordHash: adminPasswordHash,
      role: UserRole.ADMIN,
    },
  });

  const customer = await prisma.user.upsert({
    where: { email: 'customer@sugandhinispices.com' },
    update: {},
    create: {
      name: 'Ananya Deshmukh',
      email: 'customer@sugandhinispices.com',
      phone: '+91 98201 55432',
      passwordHash: customerPasswordHash,
      role: UserRole.CUSTOMER,
    },
  });

  const existingAddresses = await prisma.address.count({ where: { userId: customer.id } });
  if (existingAddresses === 0) {
    await prisma.address.createMany({
      data: [
        {
          userId: customer.id,
          label: 'Home',
          fullName: 'Ananya Deshmukh',
          phone: '+91 98201 55432',
          line1: '14 Lotus Residency, Prabhat Road',
          line2: 'Near Deccan Gymkhana',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411004',
          country: 'India',
          isDefault: true,
        },
        {
          userId: customer.id,
          label: 'Parents Home',
          fullName: 'Raghav Deshmukh',
          phone: '+91 98201 55400',
          line1: '802 Heritage Enclave, Satellite',
          city: 'Ahmedabad',
          state: 'Gujarat',
          postalCode: '380015',
          country: 'India',
          isDefault: false,
        },
      ],
    });
  }

  // 3. Categories
  const categoryDefinitions = [
    {
      name: 'Whole Spices',
      slug: 'whole-spices',
      description: 'Sun-dried, aromatic whole spices sourced directly from single-origin Indian farms.',
      imageUrl: '/images/categories/whole-spices.jpg',
      sortOrder: 1,
    },
    {
      name: 'Ground Spices',
      slug: 'ground-spices',
      description: 'Cold-ground in small batches to lock in natural essential oils, colour, and potency.',
      imageUrl: '/images/categories/ground-spices.jpg',
      sortOrder: 2,
    },
    {
      name: 'Blended Masalas',
      slug: 'blended-masalas',
      description: 'Time-honoured heirloom recipes crafted with balanced roasting and zero fillers.',
      imageUrl: '/images/categories/blended-masalas.jpg',
      sortOrder: 3,
    },
    {
      name: 'Everyday Spices',
      slug: 'everyday-spices',
      description: 'Essential daily tadka & pantry staples selected for consistent aroma and purity.',
      imageUrl: '/images/categories/everyday-spices.jpg',
      sortOrder: 4,
    },
    {
      name: 'Special Spice Blends',
      slug: 'special-spice-blends',
      description: 'Chef-curated regional spice blends for celebratory biryanis, curries, and festive feasts.',
      imageUrl: '/images/categories/special-spice-blends.jpg',
      sortOrder: 5,
    },
  ];

  const categoriesBySlug: Record<string, string> = {};
  for (const cat of categoryDefinitions) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        sortOrder: cat.sortOrder,
      },
      create: cat,
    });
    categoriesBySlug[cat.slug] = saved.id;
  }

  // 4. Sample Products (including Garam Masala (Whole) & Coriander Seeds)
  const sampleProducts = [
    {
      name: 'Garam Masala (Whole)',
      slug: 'garam-masala-whole',
      sku: 'SUG-GMW',
      categorySlug: 'blended-masalas',
      shortDescription:
        'Hand-selected whole spice symphony of Malabar black pepper, green cardamom, Ceylon cinnamon, cloves, and bay leaf.',
      fullDescription:
        'Sugandhini Garam Masala (Whole) brings together 11 noble whole spices harvested at peak maturity from Kerala, Idukki, and Unjha. Cleaned, sun-cured, and packed without artificial oils or colour so you can dry-roast and grind fresh or temper directly into rich gravies, biryanis, and slow-simmered dals.',
      ingredients:
        'Black Peppercorns, Green Cardamom, Black Cardamom, Cinnamon Bark, Cloves, Cumin Seeds, Coriander Seeds, Mace, Nutmeg, Star Anise, Indian Bay Leaf.',
      usageInstructions:
        'Lightly dry-roast on a low flame for 60 seconds until fragrant, then grind into a warm coarse powder or temper whole in ghee at the start of cooking.',
      storageInstructions:
        'Store in an airtight glass jar in a cool, dry place away from direct sunlight and moisture.',
      isFeatured: true,
      isBestseller: true,
      imageUrl: '/images/products/garam-masala-whole.jpg',
      basePrice100g: 185,
      salePrice100g: 159,
    },
    {
      name: 'Coriander Seeds (Dhania Sabut)',
      slug: 'coriander-seeds',
      sku: 'SUG-COR',
      categorySlug: 'whole-spices',
      shortDescription:
        'Golden-amber, citrusy Rajasthani coriander seeds packed with sweet floral aroma and high essential oil content.',
      fullDescription:
        'Harvested from the mineral-rich soils of Kota and Ramganj Mandi, Sugandhini Coriander Seeds are triple-cleaned, sortex-graded, and gently cured to preserve their crisp, lemony-warm flavour profile—the backbone of Indian curries, chutneys, and spice rubs.',
      ingredients: '100% Pure Whole Coriander Seeds (Coriandrum sativum).',
      usageInstructions:
        'Toast lightly and crush in a mortar & pestle for pakoras, sabzis, and sambar powders, or steep in warm water for traditional morning infusions.',
      storageInstructions:
        'Keep tightly sealed in a cool, dry pantry. Retain natural aroma for up to 12 months.',
      isFeatured: true,
      isBestseller: true,
      imageUrl: '/images/products/coriander-seeds.jpg',
      basePrice100g: 95,
      salePrice100g: 79,
    },
    {
      name: 'Kashmiri Red Chilli Powder',
      slug: 'kashmiri-red-chilli-powder',
      sku: 'SUG-KRC',
      categorySlug: 'ground-spices',
      shortDescription:
        'Vibrant crimson colour with gentle, rounded warmth—cold-ground from stemless sun-dried Kashmiri chillies.',
      fullDescription:
        'Our Kashmiri Red Chilli Powder delivers signature restaurant-grade ruby colour without overpowering heat. Cold-milled below 40°C so natural carotenoids and delicate fruity notes stay intact.',
      ingredients: '100% Stemless Kashmiri Red Chillies (Zero added colour or Sudan dye).',
      usageInstructions:
        'Bloom in warm ghee or oil for vibrant rogan josh, butter paneer, tandoori marinades, and daily tadka.',
      storageInstructions:
        'Store airtight away from steam and sunlight to preserve natural crimson hue.',
      isFeatured: true,
      isBestseller: true,
      imageUrl: '/images/products/kashmiri-red-chilli-powder.jpg',
      basePrice100g: 165,
      salePrice100g: 145,
    },
    {
      name: 'Lakadong Turmeric Powder (Haldi)',
      slug: 'lakadong-turmeric-powder',
      sku: 'SUG-LKT',
      categorySlug: 'ground-spices',
      shortDescription:
        'High-curcumin (7%+) single-origin Meghalaya turmeric with deep earthy aroma and golden warmth.',
      fullDescription:
        'Sourced from smallholder farms in the Jaintia Hills of Meghalaya, Lakadong Turmeric is prized for its naturally high curcumin content, radiant golden pigment, and velvety finish.',
      ingredients: '100% Single-Origin Lakadong Turmeric Rhizomes.',
      usageInstructions:
        'Use a pinch in daily dals and sabzis, or whisk half a teaspoon with warm milk and black pepper for golden turmeric lattes.',
      storageInstructions: 'Keep in an opaque airtight container away from light and moisture.',
      isFeatured: true,
      isBestseller: false,
      imageUrl: '/images/products/lakadong-turmeric-powder.jpg',
      basePrice100g: 175,
      salePrice100g: 149,
    },
    {
      name: 'Unjha Cumin Seeds (Jeera)',
      slug: 'unjha-cumin-seeds',
      sku: 'SUG-JRA',
      categorySlug: 'everyday-spices',
      shortDescription:
        'Bold, aromatic Gujarat cumin seeds prized for instant crackling tadka and earthy nutty depth.',
      fullDescription:
        'Directly sourced from India’s famed spice capital Unjha, our Jeera undergoes multi-stage gravity cleaning so every spoonful is pure, uniform, and deeply fragrant.',
      ingredients: '100% Machine-Cleaned Unjha Cumin Seeds.',
      usageInstructions:
        'Crackle in hot ghee or oil at the beginning of tempering, or dry-roast and grind for raita and chaas.',
      storageInstructions: 'Store in a moisture-free airtight jar.',
      isFeatured: false,
      isBestseller: true,
      imageUrl: '/images/products/unjha-cumin-seeds.jpg',
      basePrice100g: 135,
      salePrice100g: 115,
    },
    {
      name: 'Green Cardamom Pods (Elaichi)',
      slug: 'green-cardamom-pods',
      sku: 'SUG-ELC',
      categorySlug: 'whole-spices',
      shortDescription:
        'Bold 8mm+ Idukki emerald pods bursting with sweet, floral, eucalyptus-kissed essential oils.',
      fullDescription:
        'Handpicked in the misty Western Ghats of Idukki, our bold 8mm green cardamom pods elevate masala chai, kheer, mithai, and royal biryanis.',
      ingredients: '100% Bold Grade Alleppey Green Cardamom Pods.',
      usageInstructions:
        'Lightly bruise the pod before steeping in chai or infusing biryanis and desserts.',
      storageInstructions: 'Store tightly sealed in a cool, dark place.',
      isFeatured: true,
      isBestseller: false,
      imageUrl: '/images/products/green-cardamom-pods.jpg',
      basePrice100g: 390,
      salePrice100g: 349,
    },
    {
      name: 'Royal Garam Masala Blend',
      slug: 'royal-garam-masala-blend',
      sku: 'SUG-RGM',
      categorySlug: 'blended-masalas',
      shortDescription:
        'Slow-roasted, stone-ground heirloom finishing spice blend for authentic North Indian curries.',
      fullDescription:
        'Crafted in small batches using slow-roasting followed by cold grinding, our Royal Garam Masala Blend imparts warm sophistication when sprinkled in the final minutes of cooking.',
      ingredients:
        'Coriander, Cumin, Black Pepper, Cassia, Cloves, Nutmeg, Mace, Green Cardamom, Black Cardamom, Bay Leaf.',
      usageInstructions:
        'Sprinkle ¼ to ½ teaspoon over dishes just before turning off the flame to preserve volatile aromatics.',
      storageInstructions: 'Keep tightly capped in a cool pantry.',
      isFeatured: false,
      isBestseller: true,
      imageUrl: '/images/products/royal-garam-masala-blend.jpg',
      basePrice100g: 195,
      salePrice100g: 169,
    },
    {
      name: 'Shahi Biryani & Pulao Masala',
      slug: 'shahi-biryani-masala',
      sku: 'SUG-SBM',
      categorySlug: 'special-spice-blends',
      shortDescription:
        'Fragrant celebratory spice blend with stone flower, rose petals, saffron notes, and mace.',
      fullDescription:
        'Designed for layered dum biryanis and festive pulaos, this aromatic blend balances floral cardamom and rose notes with warm cloves, nutmeg, and black pepper.',
      ingredients:
        'Black Cardamom, Green Cardamom, Cinnamon, Cloves, Mace, Nutmeg, Star Anise, Stone Flower, Dried Rose Petals, Cumin, Coriander, Shahi Jeera.',
      usageInstructions:
        'Layer 1.5 tablespoons per 500g basmati rice along with caramelized onions and mint.',
      storageInstructions: 'Store in an airtight container away from heat.',
      isFeatured: true,
      isBestseller: false,
      imageUrl: '/images/products/shahi-biryani-masala.jpg',
      basePrice100g: 215,
      salePrice100g: 189,
    },
    {
      name: 'Kitchen King Masala',
      slug: 'kitchen-king-masala',
      sku: 'SUG-KKM',
      categorySlug: 'special-spice-blends',
      shortDescription:
        'All-purpose North Indian curry blend bringing balanced warmth and richness to everyday vegetables.',
      fullDescription:
        'A versatile pantry hero blending roasted whole spices, kasuri methi, and dry ginger for effortless homestyle paneer, kofta, and mixed vegetable curries.',
      ingredients:
        'Coriander, Cumin, Red Chilli, Turmeric, Black Pepper, Dry Ginger, Kasuri Methi, Mustard, Fennel, Cardamom, Cloves, Asafoetida.',
      usageInstructions: 'Add 1–2 teaspoons while sautéing tomato-onion masala.',
      storageInstructions: 'Store in a cool, dry place.',
      isFeatured: false,
      isBestseller: false,
      imageUrl: '/images/products/kitchen-king-masala.jpg',
      basePrice100g: 155,
      salePrice100g: 135,
    },
    {
      name: 'Malabar Black Peppercorns (Kali Mirch)',
      slug: 'black-peppercorns',
      sku: 'SUG-BPP',
      categorySlug: 'everyday-spices',
      shortDescription:
        'Bold TGSEB-grade Tellicherry black peppercorns with sharp piperine bite and woody citrus aroma.',
      fullDescription:
        'Single-estate Malabar black peppercorns sun-dried on bamboo mats for unmistakable pungency, ideal for pepper mills, rasam, kadha, and marinades.',
      ingredients: '100% Bold Tellicherry Black Peppercorns.',
      usageInstructions: 'Freshly crack over soups, salads, eggs, or simmer whole in broths and rasam.',
      storageInstructions: 'Keep in a dry, sealed jar away from humidity.',
      isFeatured: false,
      isBestseller: false,
      imageUrl: '/images/products/black-peppercorns.jpg',
      basePrice100g: 220,
      salePrice100g: 195,
    },
  ];

  const weightTiers = [
    { label: '50g', grams: 50, multiplier: 0.56 },
    { label: '100g', grams: 100, multiplier: 1.0 },
    { label: '200g', grams: 200, multiplier: 1.9 },
    { label: '500g', grams: 500, multiplier: 4.5 },
    { label: '1kg', grams: 1000, multiplier: 8.6 },
  ];

  const seededProducts: Record<string, { id: string; variantId: string; price: number }> = {};

  for (const p of sampleProducts) {
    const existing = await prisma.product.findUnique({
      where: { slug: p.slug },
      include: { variants: true },
    });

    if (!existing) {
      const created = await prisma.product.create({
        data: {
          name: p.name,
          slug: p.slug,
          sku: p.sku,
          categoryId: categoriesBySlug[p.categorySlug],
          shortDescription: p.shortDescription,
          fullDescription: p.fullDescription,
          ingredients: p.ingredients,
          usageInstructions: p.usageInstructions,
          storageInstructions: p.storageInstructions,
          isFeatured: p.isFeatured,
          isBestseller: p.isBestseller,
          isActive: true,
          averageRating: 4.8,
          reviewCount: 2,
          metaTitle: `${p.name} | Sugandhini Spices`,
          metaDescription: p.shortDescription,
          images: {
            create: [
              {
                url: p.imageUrl,
                altText: `${p.name} — Sugandhini Spices`,
                sortOrder: 0,
                isPrimary: true,
              },
            ],
          },
          variants: {
            create: weightTiers.map((tier) => ({
              weightLabel: tier.label,
              weightGrams: tier.grams,
              sku: `${p.sku}-${tier.label.toUpperCase()}`,
              regularPrice: Math.round(p.basePrice100g * tier.multiplier),
              salePrice: Math.round(p.salePrice100g * tier.multiplier),
              stock: 60,
              isActive: true,
            })),
          },
        },
        include: { variants: true },
      });

      const defaultVar = created.variants.find((v) => v.weightLabel === '100g') || created.variants[0];
      seededProducts[p.slug] = {
        id: created.id,
        variantId: defaultVar.id,
        price: Number(defaultVar.salePrice ?? defaultVar.regularPrice),
      };
    } else {
      const defaultVar = existing.variants.find((v) => v.weightLabel === '100g') || existing.variants[0];
      seededProducts[p.slug] = {
        id: existing.id,
        variantId: defaultVar.id,
        price: Number(defaultVar.salePrice ?? defaultVar.regularPrice),
      };
    }
  }

  // 5. Coupons
  await prisma.coupon.upsert({
    where: { code: 'PURE10' },
    update: {},
    create: {
      code: 'PURE10',
      description: '10% off on orders above ₹499 (up to ₹250)',
      discountType: DiscountType.PERCENTAGE,
      discountValue: 10,
      minOrderAmount: 499,
      maxDiscountAmount: 250,
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: 'WELCOME150' },
    update: {},
    create: {
      code: 'WELCOME150',
      description: 'Flat ₹150 off on orders above ₹999',
      discountType: DiscountType.FIXED,
      discountValue: 150,
      minOrderAmount: 999,
      isActive: true,
    },
  });

  // 6. Banners
  const existingBanners = await prisma.banner.count();
  if (existingBanners === 0) {
    await prisma.banner.createMany({
      data: [
        {
          title: 'Discover the True Taste of India',
          subtitle: 'Pure Flavours, Naturally Yours.',
          ctaText: 'Shop All Spices',
          ctaLink: '/shop',
          imageUrl: '/images/banners/hero-spices.jpg',
          position: 'HERO',
          sortOrder: 0,
          isActive: true,
        },
        {
          title: 'Heirloom Whole Spices — Fresh Harvest',
          subtitle: 'Hand-graded Garam Masala (Whole), Unjha Jeera & Golden Coriander Seeds.',
          ctaText: 'Explore Whole Spices',
          ctaLink: '/categories/whole-spices',
          imageUrl: '/images/banners/promo-whole-spices.jpg',
          position: 'PROMO',
          sortOrder: 1,
          isActive: true,
        },
      ],
    });
  }

  // 7. CMS Content Blocks & Legal Pages
  const cmsBlocks = [
    {
      key: 'our_story',
      title: 'Rooted in Indian Spice Heritage',
      content:
        'Born from a legacy of spice merchants who believed aroma should never be compromised, Sugandhini Spices partners directly with single-origin farmers across Unjha, Ramganj Mandi, Idukki, Kashmir, and Meghalaya. Every batch is cleaned, slow-cured, and cold-milled in small runs to honour traditional Indian kitchens.',
    },
    {
      key: 'why_choose_us',
      title: 'Why Choose Sugandhini Spices?',
      content:
        'From farm-gate procurement to triple-layer aroma-lock packaging, every pack undergoes strict purity, moisture, and essential-oil checks.',
      metadataJson: {
        pillars: [
          { title: '100% Pure & Unadulterated', detail: 'Zero artificial colours, fillers, starch, or synthetic flavour oils.' },
          { title: 'Cold-Ground Freshness', detail: 'Low-temperature milling preserves volatile essential oils and natural colour.' },
          { title: 'Single-Origin Sourcing', detail: 'Direct partnerships with celebrated spice belts across India.' },
          { title: 'Aroma-Lock Packaging', detail: 'Hygienically sealed food-grade pouches keeping spices vibrant for months.' },
        ],
      },
    },
    {
      key: 'quality_focus',
      title: '100% Quality Focus — Every Batch Tested',
      content:
        'Every harvest lot is screened for purity, volatile oil richness, moisture balance, and pesticide safety before it earns the Sugandhini crest.',
    },
    {
      key: 'about_us',
      title: 'About Sugandhini Spices',
      content:
        'Sugandhini Spices was founded with a singular mission: to bring unadulterated, deeply aromatic Indian spices back to modern dining tables. Our spice masters curate harvests at peak season, clean every seed with precision, and pack them fresh in small batches so every tadka, marinade, and festive curry blooms with authentic Indian character.',
    },
    {
      key: 'privacy_policy',
      title: 'Privacy Policy',
      content:
        'Sugandhini Spices respects your privacy and protects your personal data. We collect only the information needed to process orders, arrange deliveries, provide customer support, and improve your shopping experience. Payment transactions processed via Razorpay are encrypted using industry-standard SSL/TLS and PCI-DSS compliant infrastructure; we never store raw card numbers or UPI PINs on our servers.',
    },
    {
      key: 'terms_and_conditions',
      title: 'Terms & Conditions',
      content:
        'By accessing and placing orders on Sugandhini Spices, you agree to provide accurate delivery and contact information. All product prices are listed in Indian Rupees (INR) and applicable GST is displayed transparently at checkout. We reserve the right to update product availability, pricing, and promotional coupon terms at any time.',
    },
    {
      key: 'shipping_return_policy',
      title: 'Shipping & Return Policy',
      content:
        'Orders are dispatched within 24–48 business hours from our facility. Pan-India delivery typically takes 3–6 business days depending on your pin code. Enjoy complimentary shipping on orders above ₹799. Due to the perishable food-grade nature of spices, opened packs cannot be returned unless damaged or incorrect upon arrival—please share an unboxing photo within 48 hours of delivery for an instant replacement or refund.',
    },
    {
      key: 'faq',
      title: 'Frequently Asked Questions',
      content: 'Find answers about our spice sourcing, shelf life, shipping, and payments.',
      metadataJson: {
        items: [
          {
            q: 'Are Sugandhini Spices 100% natural without added colours or preservatives?',
            a: 'Yes. All our whole spices, ground powders, and blended masalas contain zero artificial dyes, fillers, or synthetic preservatives.',
          },
          {
            q: 'What weight options are available?',
            a: 'Most spices are available in 50g, 100g, 200g, 500g, and 1kg packs so you can buy trial sizes or family pantry packs.',
          },
          {
            q: 'How long do Sugandhini Spices stay fresh?',
            a: 'Whole spices retain peak aroma for 12–18 months and ground blends for 9–12 months when stored in airtight jars away from sunlight and moisture.',
          },
          {
            q: 'What payment methods do you accept?',
            a: 'We accept UPI (GPay, PhonePe, Paytm), Credit & Debit Cards, Net Banking via Razorpay, as well as Cash on Delivery across serviceable Indian pin codes.',
          },
          {
            q: 'How can I download my GST invoice?',
            a: 'Log in to My Orders, select your order, and click Download / Print Invoice.',
          },
        ],
      },
    },
  ];

  for (const block of cmsBlocks) {
    await prisma.cmsContent.upsert({
      where: { key: block.key },
      update: {},
      create: block,
    });
  }

  // 8. Sample Reviews
  const garamId = seededProducts['garam-masala-whole'].id;
  const corianderId = seededProducts['coriander-seeds'].id;
  const turmericId = seededProducts['lakadong-turmeric-powder'].id;

  const sampleReviews = [
    {
      productId: garamId,
      userId: customer.id,
      rating: 5,
      title: 'Unmatched aroma as soon as you open the pack',
      comment:
        'You can visibly tell the cloves, green cardamom pods, and cinnamon bark are fresh harvest. Roasting and grinding this whole Garam Masala transformed our Sunday mutton curry.',
      isVerifiedPurchase: true,
      isApproved: true,
    },
    {
      productId: corianderId,
      userId: customer.id,
      rating: 5,
      title: 'Clean, citrusy, zero dust',
      comment:
        'Every seed is plump and golden-green. No twigs or husk at all, and the fresh citrusy scent fills the kitchen when dry-roasted.',
      isVerifiedPurchase: true,
      isApproved: true,
    },
    {
      productId: turmericId,
      userId: admin.id,
      rating: 5,
      title: 'Deep golden colour with just half a spoon',
      comment:
        'Authentic high-curcumin Lakadong haldi. Rich earthy fragrance and vibrant natural colour.',
      isVerifiedPurchase: false,
      isApproved: true,
    },
  ];

  for (const r of sampleReviews) {
    await prisma.review.upsert({
      where: { productId_userId: { productId: r.productId, userId: r.userId } },
      update: {},
      create: r,
    });
  }

  // 9. Sample Order for Customer & Admin Dashboard metrics
  const existingOrders = await prisma.order.count();
  if (existingOrders === 0) {
    const gm = seededProducts['garam-masala-whole'];
    const cor = seededProducts['coriander-seeds'];
    const subtotal = gm.price * 2 + cor.price * 2;
    const taxAmount = Number((subtotal * 0.05).toFixed(2));
    const totalAmount = Number((subtotal + taxAmount).toFixed(2));

    await prisma.order.create({
      data: {
        orderNumber: 'SUG-100241',
        userId: customer.id,
        addressSnapshot: {
          fullName: 'Ananya Deshmukh',
          phone: '+91 98201 55432',
          line1: '14 Lotus Residency, Prabhat Road',
          line2: 'Near Deccan Gymkhana',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411004',
          country: 'India',
        },
        subtotal,
        discountAmount: 0,
        shippingCharge: 0,
        taxAmount,
        taxRate: 5,
        totalAmount,
        paymentMethod: PaymentMethod.RAZORPAY,
        paymentStatus: PaymentStatus.PAID,
        orderStatus: OrderStatus.DELIVERED,
        shippingCarrier: 'BlueDart Express',
        trackingNumber: 'BD998172635IN',
        items: {
          create: [
            {
              productId: gm.id,
              variantId: gm.variantId,
              productName: 'Garam Masala (Whole)',
              productSlug: 'garam-masala-whole',
              weightLabel: '100g',
              sku: 'SUG-GMW-100G',
              imageUrl: '/images/products/garam-masala-whole.jpg',
              unitPrice: gm.price,
              quantity: 2,
              totalPrice: gm.price * 2,
            },
            {
              productId: cor.id,
              variantId: cor.variantId,
              productName: 'Coriander Seeds (Dhania Sabut)',
              productSlug: 'coriander-seeds',
              weightLabel: '100g',
              sku: 'SUG-COR-100G',
              imageUrl: '/images/products/coriander-seeds.jpg',
              unitPrice: cor.price,
              quantity: 2,
              totalPrice: cor.price * 2,
            },
          ],
        },
      },
    });
  }

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
