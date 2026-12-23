import { config, fields, collection, singleton } from '@keystatic/core';
import { blogSingleton, postsCollection } from './src/lib/cms/blog-schema';

// Safe check for process.env in both browser and node environments
const getEnvVar = (key: string): string => {
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key]!;
  }
  try {
    return (import.meta as any).env?.[key] || '';
  } catch {
    return '';
  }
};

const storageMode = (getEnvVar('KEYSTATIC_STORAGE_KIND') as 'local' | 'github' | 'cloud') || 'local';
const repoOwner = getEnvVar('KEYSTATIC_REPO_OWNER');
const repoName = getEnvVar('KEYSTATIC_REPO_NAME');
const cloudProject = getEnvVar('KEYSTATIC_CLOUD_PROJECT');

// A photo from the Photos collection. Only its slug is stored in the page.
const photoField = () => fields.relationship({ label: 'Photo', collection: 'photos' });

const linkList = (label: string) =>
  fields.array(
    fields.object({
      label: fields.text({ label: 'Label' }),
      href: fields.text({ label: 'URL Path' }),
    }),
    { label, itemLabel: (props) => props.fields.label.value || 'Link' }
  );

export default config({
  storage:
    storageMode === 'github' && repoOwner && repoName
      ? {
          kind: 'github',
          // Keystatic edits the repo's default branch: make `staging` the default
          // branch on GitHub (docs/AGENCY_STANDARDS.md). It has no branch setting.
          repo: `${repoOwner}/${repoName}` as `${string}/${string}`,
        }
      : storageMode === 'cloud'
      ? {
          kind: 'cloud',
        }
      : {
          kind: 'local',
        },
  ...(cloudProject ? { cloud: { project: cloudProject } } : {}),
  ui: {
    navigation: {
      Website: ['pages', 'photos'],
      Settings: ['navigation', 'siteSettings', 'intakePopup', 'redirects'],
      // The public blog pages are switched off (src/pages/_blog), see docs/BLOG.md.
      'Blog (not live)': ['posts', 'blog'],
    },
  },
  collections: {
    pages: collection({
      label: 'Pages',
      slugField: 'slug',
      path: 'src/content/pages/*',
      format: { data: 'json' },
      schema: {
        slug: fields.slug({ name: { label: 'Slug' } }),
        title: fields.text({
          label: 'Page Title',
          description: 'Shown in the browser tab and in Google. Keep it under about 60 characters.',
          validation: { isRequired: true },
        }),
        description: fields.text({
          label: 'Meta Description',
          description: 'The text under the title in Google. About 150 characters.',
          multiline: true,
        }),
        seo: fields.object(
          {
            schemaType: fields.select({
              label: 'Page Type (structured data)',
              options: [
                { label: 'Web Page', value: 'WebPage' },
                { label: 'About Page', value: 'AboutPage' },
                { label: 'Contact Page', value: 'ContactPage' },
                { label: 'Collection / Listing Page', value: 'CollectionPage' },
                { label: 'FAQ Page', value: 'FAQPage' },
              ],
              defaultValue: 'WebPage',
            }),
            ogImage: fields.text({
              label: 'Social Share Image',
              description: 'Path or URL, 1200 x 630. Leave empty for the default from Site Settings.',
            }),
            noindex: fields.checkbox({ label: 'Hide from search engines', defaultValue: false }),
            faqs: fields.array(
              fields.object({
                question: fields.text({ label: 'Question' }),
                answer: fields.text({ label: 'Answer', multiline: true }),
              }),
              {
                label: 'FAQ structured data',
                description: 'Only add questions that are visible on the page.',
                itemLabel: (props) => props.fields.question.value || 'Question',
              }
            ),
          },
          { label: 'SEO & Structured Data' }
        ),
        sections: fields.blocks(
          {
            hero: {
              label: 'Hero (page opener)',
              itemLabel: (props) => `Hero: ${props.fields.title.value}`,
              schema: fields.object({
                title: fields.text({
                  label: 'Headline',
                  description: 'The main title of the page. Press Enter to choose where a line breaks.',
                  multiline: true,
                  validation: { isRequired: true },
                }),
                subtitle: fields.text({ label: 'Introduction', multiline: true }),
                layout: fields.select({
                  label: 'Size',
                  options: [
                    { label: 'Full (home page)', value: 'full' },
                    { label: 'Compact (other pages)', value: 'compact' },
                  ],
                  defaultValue: 'compact',
                }),
                photo: photoField(),
                primaryCtaText: fields.text({ label: 'Main Button Text' }),
                primaryCtaLink: fields.text({ label: 'Main Button Link' }),
                secondaryCtaText: fields.text({ label: 'Second Button Text' }),
                secondaryCtaLink: fields.text({ label: 'Second Button Link' }),
                facts: fields.array(
                  fields.object({
                    label: fields.text({ label: 'Label' }),
                    value: fields.text({ label: 'Value' }),
                  }),
                  {
                    label: 'Facts under the photo',
                    description: 'Four fit on one row.',
                    itemLabel: (props) => props.fields.label.value || 'Fact',
                  }
                ),
              }),
            },
            services: {
              label: 'Services (photo panels)',
              itemLabel: (props) => `Services: ${props.fields.heading.value}`,
              schema: fields.object({
                heading: fields.text({ label: 'Heading', multiline: true }),
                description: fields.text({ label: 'Introduction', multiline: true }),
                items: fields.array(
                  fields.object({
                    title: fields.text({ label: 'Service', multiline: true }),
                    summary: fields.text({ label: 'Summary', multiline: true }),
                    price: fields.text({ label: 'Price' }),
                    photo: photoField(),
                    ctaText: fields.text({ label: 'Link Text' }),
                    ctaLink: fields.text({ label: 'Link' }),
                  }),
                  { label: 'Services', itemLabel: (props) => props.fields.title.value || 'Service' }
                ),
              }),
            },
            packages: {
              label: 'Packages (with / without meal plan)',
              itemLabel: (props) => `Packages: ${props.fields.heading.value}`,
              schema: fields.object({
                heading: fields.text({ label: 'Heading', multiline: true }),
                description: fields.text({ label: 'Introduction', multiline: true }),
                withoutText: fields.text({ label: 'Text for "Zonder voedingsschema"', multiline: true }),
                withText: fields.text({ label: 'Text for "Met voedingsschema"', multiline: true }),
                items: fields.array(
                  fields.object({
                    name: fields.text({ label: 'Package Name' }),
                    mealPlan: fields.checkbox({
                      label: 'Includes a meal plan',
                      description: 'Decides which of the two columns the package is in.',
                      defaultValue: false,
                    }),
                    pricePrefix: fields.text({ label: 'Text Before the Price', description: 'For example "Vanaf"' }),
                    price: fields.text({ label: 'Price' }),
                    priceSuffix: fields.text({ label: 'Text After the Price', description: 'For example "per maand"' }),
                    description: fields.text({ label: 'Description', multiline: true }),
                    featuresList: fields.text({ label: 'What is included (one per line)', multiline: true }),
                    ctaText: fields.text({ label: 'Button Text' }),
                    ctaLink: fields.text({
                      label: 'Button Link',
                      description: 'For example /contact/?pakket=online-coaching. The name after pakket= preselects that package in the form.',
                    }),
                  }),
                  { label: 'Packages', itemLabel: (props) => props.fields.name.value || 'Package' }
                ),
                extrasHeading: fields.text({ label: 'Extras Heading' }),
                extras: fields.array(
                  fields.object({
                    title: fields.text({ label: 'Extra' }),
                    detail: fields.text({ label: 'Detail' }),
                    price: fields.text({ label: 'Price' }),
                  }),
                  { label: 'Extras', itemLabel: (props) => props.fields.title.value || 'Extra' }
                ),
                note: fields.text({ label: 'Note Below', multiline: true }),
              }),
            },
            principles: {
              label: 'Principles (checkerboard with photos)',
              itemLabel: (props) => `Principles: ${props.fields.heading.value}`,
              schema: fields.object({
                heading: fields.text({ label: 'Heading', multiline: true }),
                description: fields.text({ label: 'Introduction', multiline: true }),
                items: fields.array(
                  fields.object({
                    title: fields.text({ label: 'Title' }),
                    description: fields.text({ label: 'Text', multiline: true }),
                    photo: photoField(),
                  }),
                  {
                    label: 'Principles',
                    description: 'Four fill the row on a wide screen.',
                    itemLabel: (props) => props.fields.title.value || 'Principle',
                  }
                ),
              }),
            },
            features: {
              label: 'What You Get (list with photo)',
              itemLabel: (props) => `List: ${props.fields.heading.value}`,
              schema: fields.object({
                heading: fields.text({ label: 'Heading', multiline: true }),
                description: fields.text({ label: 'Introduction', multiline: true }),
                tone: fields.select({
                  label: 'Background',
                  options: [
                    { label: 'White', value: 'light' },
                    { label: 'Black', value: 'dark' },
                  ],
                  defaultValue: 'light',
                }),
                photo: photoField(),
                photoSide: fields.select({
                  label: 'Photo Side',
                  options: [
                    { label: 'Right', value: 'right' },
                    { label: 'Left', value: 'left' },
                  ],
                  defaultValue: 'right',
                }),
                photoColor: fields.checkbox({
                  label: 'Show the photo in color',
                  description: 'For product images such as the app. Photos of people stay black and white.',
                  defaultValue: false,
                }),
                items: fields.array(
                  fields.object({
                    title: fields.text({ label: 'Title' }),
                    description: fields.text({ label: 'Text', multiline: true }),
                  }),
                  { label: 'Items', itemLabel: (props) => props.fields.title.value || 'Item' }
                ),
              }),
            },
            results: {
              label: 'Results (before and after)',
              itemLabel: (props) => `Results: ${props.fields.heading.value}`,
              schema: fields.object({
                heading: fields.text({ label: 'Heading', multiline: true }),
                description: fields.text({ label: 'Introduction', multiline: true }),
                items: fields.array(fields.object({ photo: photoField() }), {
                  label: 'Photos',
                  description: 'Only use photos the client has given permission for.',
                  itemLabel: (props) => props.fields.photo.value || 'Photo',
                }),
              }),
            },
            reviews: {
              label: 'Customer Reviews',
              itemLabel: (props) => `Reviews: ${props.fields.heading.value}`,
              schema: fields.object({
                heading: fields.text({ label: 'Heading' }),
                items: fields.array(
                  fields.object({
                    quote: fields.text({ label: 'Review', multiline: true }),
                    highlight: fields.text({
                      label: 'Highlight',
                      description: 'Only for the first review: a literal part of it, shown very large.',
                    }),
                    author: fields.text({ label: 'Name' }),
                  }),
                  {
                    label: 'Reviews',
                    description: 'Real reviews only, in the words of the customer.',
                    itemLabel: (props) => props.fields.author.value || 'Review',
                  }
                ),
              }),
            },
            coach: {
              label: 'Coach (portrait with name)',
              itemLabel: (props) => `Coach: ${props.fields.heading.value}`,
              schema: fields.object({
                heading: fields.text({ label: 'Name', multiline: true, validation: { isRequired: true } }),
                body: fields.text({ label: 'Text', description: 'An empty line starts a new paragraph.', multiline: true }),
                photo: photoField(),
                factsHeading: fields.text({ label: 'List Heading' }),
                factsList: fields.text({ label: 'List (one per line)', multiline: true }),
                ctaText: fields.text({ label: 'Button Text' }),
                ctaLink: fields.text({ label: 'Button Link' }),
              }),
            },
            gallery: {
              label: 'Photo Strip (Instagram)',
              itemLabel: (props) => `Photos: ${props.fields.heading.value}`,
              schema: fields.object({
                heading: fields.text({ label: 'Heading' }),
                linkText: fields.text({ label: 'Button Text' }),
                linkUrl: fields.text({ label: 'Button Link' }),
                items: fields.array(fields.object({ photo: photoField() }), {
                  label: 'Photos',
                  description: 'Six fill the row on a wide screen.',
                  itemLabel: (props) => props.fields.photo.value || 'Photo',
                }),
              }),
            },
            contact: {
              label: 'Contact (details and form)',
              itemLabel: (props) => `Contact: ${props.fields.heading.value}`,
              schema: fields.object({
                heading: fields.text({ label: 'Heading' }),
                description: fields.text({ label: 'Introduction', multiline: true }),
                formHeading: fields.text({ label: 'Form Heading' }),
                optionsList: fields.text({
                  label: 'Choices in the form (one per line)',
                  description: 'Use the package names, so the package buttons can preselect them.',
                  multiline: true,
                }),
              }),
            },
            ctaBanner: {
              label: 'Closing Call to Action (blue)',
              itemLabel: (props) => `Call to action: ${props.fields.heading.value}`,
              schema: fields.object({
                heading: fields.text({ label: 'Headline', multiline: true, validation: { isRequired: true } }),
                subtitle: fields.text({ label: 'Text', multiline: true }),
                primaryCtaText: fields.text({ label: 'Button Text' }),
                primaryCtaLink: fields.text({ label: 'Button Link' }),
              }),
            },
            richText: {
              label: 'Text (privacy statement)',
              itemLabel: (props) => `Text: ${props.fields.title.value}`,
              schema: fields.object({
                title: fields.text({ label: 'Title' }),
                body: fields.text({ label: 'Text', multiline: true }),
                items: fields.array(
                  fields.object({
                    title: fields.text({ label: 'Title' }),
                    body: fields.text({ label: 'Text', multiline: true }),
                  }),
                  { label: 'More text blocks', itemLabel: (props) => props.fields.title.value || 'Text' }
                ),
              }),
            },
          },
          { label: 'Page Sections' }
        ),
      },
    }),
    photos: collection({
      label: 'Photos',
      slugField: 'name',
      path: 'src/content/photos/*',
      format: { data: 'json' },
      schema: {
        name: fields.slug({ name: { label: 'Name' } }),
        image: fields.image({
          label: 'Photo',
          description: 'JPG or PNG, at least 1600 pixels wide for large sections. The site makes smaller versions and turns it black and white.',
          directory: 'src/assets/photos',
          publicPath: '/src/assets/photos/',
          validation: { isRequired: true },
        }),
        alt: fields.text({
          label: 'Description (alt text)',
          description: 'What the photo shows, for people who cannot see it.',
          validation: { isRequired: true },
        }),
        focus: fields.integer({
          label: 'Focus point (0 to 100)',
          description: 'Which part stays visible when the photo is cropped: 0 is the top, 100 is the bottom.',
          defaultValue: 50,
          validation: { min: 0, max: 100 },
        }),
      },
    }),
    posts: postsCollection,
  },
  singletons: {
    blog: blogSingleton,
    siteSettings: singleton({
      label: 'Site Settings',
      path: 'src/content/settings/site',
      format: { data: 'json' },
      schema: {
        agencyName: fields.text({ label: 'Website Name', defaultValue: 'Optimize Coaching' }),
        tagline: fields.text({ label: 'Tagline' }),
        contactEmail: fields.text({ label: 'Contact Email' }),
        contactPhone: fields.text({ label: 'Phone' }),
        location: fields.text({ label: 'Location' }),
        locations: fields.array(
          fields.object({
            name: fields.text({ label: 'Gym' }),
            city: fields.text({ label: 'City' }),
          }),
          { label: 'Training Locations', itemLabel: (props) => props.fields.name.value || 'Location' }
        ),
        kvk: fields.text({ label: 'KvK Number' }),
        siteDescription: fields.text({ label: 'Site Description', multiline: true }),
        defaultOgImage: fields.text({ label: 'Default Social Share Image' }),
        socialProfiles: fields.array(fields.url({ label: 'Profile URL' }), {
          label: 'Social Profiles',
          itemLabel: (props) => props.value || 'Profile',
        }),
      },
    }),
    navigation: singleton({
      label: 'Header & Footer Navigation',
      path: 'src/content/settings/navigation',
      format: { data: 'json' },
      schema: {
        links: linkList('Header Links'),
        ctaButton: fields.object(
          {
            label: fields.text({ label: 'Button Text' }),
            href: fields.text({ label: 'Button Link' }),
          },
          { label: 'Header Button' }
        ),
        footerLinks: linkList('Footer Links'),
        legalLinks: linkList('Legal Links'),
        footerNotice: fields.text({
          label: 'Footer Notice',
          description: 'Leave empty for "© <year> <website name>".',
        }),
      },
    }),
    intakePopup: singleton({
      label: 'Intake Pop-up',
      path: 'src/content/settings/intake-popup',
      format: { data: 'json' },
      schema: {
        enabled: fields.checkbox({
          label: 'Show the pop-up',
          description: 'Home page only. Opens after 5 seconds, comes back once a minute after closing, and then never again for that visitor.',
          defaultValue: false,
        }),
        title: fields.text({
          label: 'Title',
          description: 'Press Enter to choose where a line breaks.',
          multiline: true,
        }),
        text: fields.text({ label: 'Text', multiline: true }),
        buttonText: fields.text({ label: 'Button Text' }),
      },
    }),
    redirects: singleton({
      label: 'Redirects',
      path: 'src/content/settings/redirects',
      format: { data: 'json' },
      schema: {
        rules: fields.array(
          fields.object({
            from: fields.text({ label: 'From path', validation: { isRequired: true } }),
            to: fields.text({ label: 'To path or URL', validation: { isRequired: true } }),
            permanent: fields.checkbox({ label: 'Permanent (301)', defaultValue: true }),
          }),
          {
            label: 'Redirect rules',
            description: 'Applied on the next build/deploy.',
            itemLabel: (props) => `${props.fields.from.value || '?'} → ${props.fields.to.value || '?'}`,
          }
        ),
      },
    }),
  },
});
