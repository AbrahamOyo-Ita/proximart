"use client";

export { cn } from "./lib/cn";
export { useReducedMotion } from "./lib/use-reduced-motion";
export { useOnlineStatus } from "./lib/use-online-status";
export {
  DURATION,
  EASE_OUT,
  EASE_IN_OUT,
  fadeIn,
  popIn,
  transitionBase,
  transitionFast,
} from "./lib/motion";

/* Navigation plumbing */
export {
  LinkProvider,
  useLinkRenderer,
  type LinkRenderer,
  type RenderLinkArgs,
} from "./components/link-provider";

/* Actions + inputs */
export { Button, buttonVariants, type ButtonProps } from "./components/button";
export { IconButton } from "./components/icon-button";
export { Input, type InputProps } from "./components/input";
export { Textarea, type TextareaProps } from "./components/textarea";
export { Select, type SelectOption, type SelectProps } from "./components/select";
export { Combobox, type ComboboxProps } from "./components/combobox";
export { Checkbox, type CheckboxProps } from "./components/checkbox";
export { Radio, RadioGroup, type RadioProps } from "./components/radio";
export { Switch, type SwitchProps } from "./components/switch";
export { OTPInput, type OTPInputProps } from "./components/otp-input";
export {
  PhoneInput,
  formatNigerianPhone,
  toE164,
  type PhoneInputProps,
} from "./components/phone-input";
export {
  PasswordInput,
  scorePassword,
  type PasswordStrength,
  type PasswordInputProps,
} from "./components/password-input";
export { SearchInput, type SearchInputProps } from "./components/search-input";
export { Chip, FilterChip, type ChipProps, type FilterChipProps } from "./components/chip";

/* Navigation + disclosure */
export { Tabs, TabsList, TabsTrigger, TabsContent, type TabsProps } from "./components/tabs";
export {
  SegmentedControl,
  type SegmentedControlProps,
  type SegmentedOption,
} from "./components/segmented-control";
export { Breadcrumbs, type Crumb } from "./components/breadcrumbs";
export { Pagination, getPageItems, type PaginationProps } from "./components/pagination";

/* Content */
export { Badge, DemoBadge, badgeVariants, type BadgeProps } from "./components/badge";
export {
  VerificationBadge,
  VerificationList,
  VerificationSummary,
} from "./components/verification-badge";
export { IntegrityScore, type IntegrityScoreProps } from "./components/integrity-score";
export { RatingStars, RatingInput, type RatingInputProps } from "./components/rating-stars";
export { PriceTag, type PriceTagProps } from "./components/price-tag";
export {
  Avatar,
  AvatarGroup,
  initialsFrom,
  type AvatarProps,
  type AvatarSize,
} from "./components/avatar";
export {
  Card,
  CardHeader,
  CardTitle,
  CardBody,
  CardFooter,
  type CardProps,
} from "./components/card";
export {
  ProfessionalCard,
  ProductCard,
  RentalCard,
  SpaceCard,
  PlaceCard,
  StoreCard,
  type ProfessionalCardProps,
  type ProductCardProps,
  type RentalCardProps,
  type SpaceCardProps,
  type PlaceCardProps,
  type StoreCardProps,
} from "./components/listing-cards";
export { DealCard, type DealCardProps } from "./components/deal-card";
export { Skeleton, SkeletonText } from "./components/skeleton";
export {
  ProfessionalCardSkeleton,
  ProductCardSkeleton,
  RentalCardSkeleton,
  SpaceCardSkeleton,
  PlaceCardSkeleton,
  StoreCardSkeleton,
  ListingGridSkeleton,
} from "./components/listing-skeletons";
export { EmptyState, type EmptyStateProps } from "./components/empty-state";
export { ErrorState, type ErrorStateProps } from "./components/error-state";
export { OfflineBanner, type OfflineBannerProps } from "./components/offline-banner";
export { Carousel, CarouselItem, type CarouselProps } from "./components/carousel";
export { Stepper, type StepperProps } from "./components/stepper";
export { ProgressBar, type ProgressBarProps } from "./components/progress-bar";
export { Divider } from "./components/divider";
export { Kbd } from "./components/kbd";
export {
  Calendar,
  CalendarField,
  addDaysIso,
  addMonths,
  formatLongDate,
  monthGrid,
  parseIsoDate,
  toIsoDate,
  todayIsoDate,
  type CalendarProps,
} from "./components/calendar";
export { DatePicker, type DatePickerProps } from "./components/date-picker";
export {
  TimePicker,
  formatTime12,
  timeOptions,
  type TimePickerProps,
} from "./components/time-picker";
export { InfiniteList, type InfiniteListProps } from "./components/infinite-list";

/* Overlays */
export { Toaster, toast, notify } from "./components/toast";
export {
  Dialog,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
} from "./components/dialog";
export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  type SheetContentProps,
  type SheetSide,
} from "./components/sheet";
export {
  Drawer,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  type DrawerContentProps,
} from "./components/drawer";
export {
  Tooltip,
  TooltipProvider,
  TooltipRoot,
  TooltipContent,
  type TooltipProps,
} from "./components/tooltip";
export {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverAnchor,
  PopoverClose,
} from "./components/popover";
export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioItem,
  DropdownMenuRadioGroup,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "./components/dropdown-menu";

/* Illustrations */
export * from "./illustrations";
