export interface NavSection {
  home: string;
  about: string;
  services: string;
  portfolio: string;
  testimonials: string;
  blog: string;
  contact: string;
}

export interface HeroSection {
  title: string;
  subtitle: string;
  cvButton: string;
  iam: string;
  description: string;
}

export interface AboutSection {
  title: string;
  heading: string;
  subheading: string;
  iam: string;
  name: string;
  paragraph1: string;
  paragraph2: string;
}

export interface ServiceItem {
  title: string;
  description: string;
}

export interface ServicesSection {
  title: string;
  systemsProgramming: ServiceItem;
  fullStackDevelopment: ServiceItem;
  softwareArchitecture: ServiceItem;
  networkBackendEngineering: ServiceItem;
}

export interface PortfolioSection {
  title: string;
  loading: string;
  error: string;
  retry: string;
  defaultDescription: string;
  viewProject: string;
  emptyState: string;
  miraDescription: string;
  seeAll: string;
}

export interface TestimonialsSection {
  title: string;
  leaveReview: string;
}

export interface ContactFormSection {
  title: string;
  fullName: string;
  emailAddress: string;
  subject: string;
  message: string;
  sendButton: string;
  sending: string;
  success: string;
  error: string;
}

export interface ContactSection {
  title: string;
  subtitle: string;
  officeLocation: string;
  officeLocationValue: string;
  contactNumber: string;
  contactNumberValue: string;
  emailAddress: string;
  emailAddressValue: string;
  followMe: string;
  form: ContactFormSection;
}

export interface FooterSection {
  prompt: string;
  lets: string;
  work: string;
}

export interface BlogSection {
  title: string;
  loading: string;
  error: string;
  posted: string;
  readMore: string;
  postAlt: string;
}

export interface ProjectsSection {
  title: string;
  title1: string;
  title2: string;
  back: string;
  subtitle: string;
  count: string;
  sectionHosted: string;
  sectionPinned: string;
  sectionAll: string;
  error: string;
}

export interface PortfolioContent {
  nav: NavSection;
  hero: HeroSection;
  about: AboutSection;
  services: ServicesSection;
  portfolio: PortfolioSection;
  testimonials: TestimonialsSection;
  contact: ContactSection;
  footer: FooterSection;
  blog: BlogSection;
  projects: ProjectsSection;
}

export type PortfolioSectionKey = keyof PortfolioContent;

export interface PortfolioDocumentRecord {
  id: string;
  ownerId: string;
  locale: string;
  label: string;
  content: PortfolioContent;
  createdAt?: string;
  updatedAt?: string;
}

export interface PortfolioRevisionRecord {
  id: string;
  ownerId: string;
  locale: string;
  note: string;
  content: PortfolioContent;
  createdAt?: string;
}
