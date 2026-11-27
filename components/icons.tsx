/**
 * App-wide icon set, backed by Hugeicons (@hugeicons/react + @hugeicons/core-free-icons).
 *
 * Every icon in the app is imported from here, never from the icon package directly,
 * so swapping a glyph is a one-line change. Exports are plain components that take
 * a className (size them with Tailwind, e.g. `size-4`) plus any SVG/Hugeicons prop
 * such as `strokeWidth` or `size`. Browse glyphs at https://hugeicons.com/icons.
 */
import {
  HugeiconsIcon,
  type HugeiconsIconProps,
  type IconSvgElement,
} from "@hugeicons/react"
import {
  AlarmClockIcon,
  AlertCircleIcon,
  ArrowDataTransferHorizontalIcon,
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowLeft02Icon,
  ArrowLeftDoubleIcon,
  ArrowRight01Icon,
  ArrowRight02Icon,
  ArrowRightDoubleIcon,
  ArrowTurnBackwardIcon,
  ArrowUp01Icon,
  AtIcon,
  Attachment01Icon,
  BalanceScaleIcon,
  BookOpen01Icon,
  BubbleChatIcon,
  Calendar03Icon,
  Cancel01Icon,
  CancelCircleIcon,
  CheckmarkBadge01Icon,
  CheckmarkCircle02Icon,
  CircleIcon,
  Clock01Icon,
  CloudUploadIcon,
  ComputerTerminal01Icon,
  Copy01Icon,
  CubeIcon,
  CustomerSupportIcon,
  Delete02Icon,
  Download01Icon,
  Edit02Icon,
  File01Icon,
  File02Icon,
  FilterHorizontalIcon,
  Flag02Icon,
  Flag03Icon,
  FlowConnectionIcon,
  Folder01Icon,
  GitBranchIcon,
  GridViewIcon,
  HelpCircleIcon,
  InboxIcon,
  InformationCircleIcon,
  Layers01Icon,
  Link01Icon,
  LinkSquare02Icon,
  Loading03Icon,
  Logout01Icon,
  Mail01Icon,
  Megaphone01Icon,
  Menu01Icon,
  Message01Icon,
  MinusSignIcon,
  Moon02Icon,
  MoreHorizontalIcon,
  MoreVerticalIcon,
  Notification01Icon,
  PackageIcon,
  PencilEdit01Icon,
  PencilEdit02Icon,
  PinIcon,
  PlayIcon,
  PlusSignIcon,
  PresentationBarChart01Icon,
  RefreshIcon,
  Scissor01Icon,
  Search01Icon,
  SentIcon,
  Settings01Icon,
  Share08Icon,
  Shield01Icon,
  SourceCodeIcon,
  SparklesIcon,
  SquareLock02Icon,
  StarIcon,
  Sun03Icon,
  TaskDone01Icon,
  Tick02Icon,
  UnfoldMoreIcon,
  UserCheck01Icon,
  UserGroupIcon,
  UserIcon,
  ViewIcon,
  ViewOffSlashIcon,
  VolumeHighIcon,
  VolumeMute01Icon,
} from "@hugeicons/core-free-icons"

export type IconProps = Omit<HugeiconsIconProps, "icon" | "strokeWidth"> & {
  strokeWidth?: number | string
}

function createIcon(icon: IconSvgElement, name: string) {
  function Icon(props: IconProps) {
    const { strokeWidth, ...rest } = props
    return (
      <HugeiconsIcon
        icon={icon}
        strokeWidth={
          strokeWidth === undefined ? undefined : Number(strokeWidth)
        }
        {...rest}
      />
    )
  }
  Icon.displayName = name
  return Icon
}

export const AlarmClock = createIcon(AlarmClockIcon, "AlarmClock")
export const AlertCircle = createIcon(AlertCircleIcon, "AlertCircle")
export const Announcement01 = createIcon(Megaphone01Icon, "Announcement01")
export const ArrowDown = createIcon(ArrowDown01Icon, "ArrowDown")
export const ArrowLeft = createIcon(ArrowLeft01Icon, "ArrowLeft")
export const ArrowNarrowLeft = createIcon(ArrowLeft02Icon, "ArrowNarrowLeft")
export const ArrowNarrowRight = createIcon(ArrowRight02Icon, "ArrowNarrowRight")
export const ArrowRight = createIcon(ArrowRight01Icon, "ArrowRight")
export const AtSign = createIcon(AtIcon, "AtSign")
export const Bell01 = createIcon(Notification01Icon, "Bell01")
export const BookOpen01 = createIcon(BookOpen01Icon, "BookOpen01")
export const Calendar = createIcon(Calendar03Icon, "Calendar")
export const Check = createIcon(Tick02Icon, "Check")
export const CheckCircle = createIcon(CheckmarkCircle02Icon, "CheckCircle")
export const CheckVerified01 = createIcon(
  CheckmarkBadge01Icon,
  "CheckVerified01"
)
export const ChevronDown = createIcon(ArrowDown01Icon, "ChevronDown")
export const ChevronLeft = createIcon(ArrowLeft01Icon, "ChevronLeft")
export const ChevronLeftDouble = createIcon(
  ArrowLeftDoubleIcon,
  "ChevronLeftDouble"
)
export const ChevronRight = createIcon(ArrowRight01Icon, "ChevronRight")
export const ChevronRightDouble = createIcon(
  ArrowRightDoubleIcon,
  "ChevronRightDouble"
)
export const ChevronSelectorVertical = createIcon(
  UnfoldMoreIcon,
  "ChevronSelectorVertical"
)
export const ChevronUp = createIcon(ArrowUp01Icon, "ChevronUp")
export const Circle = createIcon(CircleIcon, "Circle")
export const ClipboardCheck = createIcon(TaskDone01Icon, "ClipboardCheck")
export const Clock = createIcon(Clock01Icon, "Clock")
export const Code02 = createIcon(SourceCodeIcon, "Code02")
export const Container = createIcon(PackageIcon, "Container")
export const Copy01 = createIcon(Copy01Icon, "Copy01")
export const Cube01 = createIcon(CubeIcon, "Cube01")
export const Dataflow01 = createIcon(FlowConnectionIcon, "Dataflow01")
export const DotsHorizontal = createIcon(MoreHorizontalIcon, "DotsHorizontal")
export const DotsVertical = createIcon(MoreVerticalIcon, "DotsVertical")
export const Download01 = createIcon(Download01Icon, "Download01")
export const Edit01 = createIcon(PencilEdit01Icon, "Edit01")
export const Edit04 = createIcon(Edit02Icon, "Edit04")
export const Edit05 = createIcon(PencilEdit02Icon, "Edit05")
export const Eye = createIcon(ViewIcon, "Eye")
export const EyeOff = createIcon(ViewOffSlashIcon, "EyeOff")
export const File01 = createIcon(File01Icon, "File01")
export const File06 = createIcon(File02Icon, "File06")
export const FilterLines = createIcon(FilterHorizontalIcon, "FilterLines")
export const Flag02 = createIcon(Flag02Icon, "Flag02")
export const Flag03 = createIcon(Flag03Icon, "Flag03")
export const FlipBackward = createIcon(ArrowTurnBackwardIcon, "FlipBackward")
export const Folder = createIcon(Folder01Icon, "Folder")
export const GitBranch01 = createIcon(GitBranchIcon, "GitBranch01")
export const Grid01 = createIcon(GridViewIcon, "Grid01")
export const HelpCircle = createIcon(HelpCircleIcon, "HelpCircle")
export const Inbox01 = createIcon(InboxIcon, "Inbox01")
export const InfoCircle = createIcon(InformationCircleIcon, "InfoCircle")
export const LayersTwo01 = createIcon(Layers01Icon, "LayersTwo01")
export const LifeBuoy01 = createIcon(CustomerSupportIcon, "LifeBuoy01")
export const Link01 = createIcon(Link01Icon, "Link01")
export const LinkExternal01 = createIcon(LinkSquare02Icon, "LinkExternal01")
export const Loading02 = createIcon(Loading03Icon, "Loading02")
export const Lock01 = createIcon(SquareLock02Icon, "Lock01")
export const LogOut01 = createIcon(Logout01Icon, "LogOut01")
export const Mail01 = createIcon(Mail01Icon, "Mail01")
export const Menu02 = createIcon(Menu01Icon, "Menu02")
export const MessageChatCircle = createIcon(BubbleChatIcon, "MessageChatCircle")
export const MessageSquare01 = createIcon(Message01Icon, "MessageSquare01")
export const Minus = createIcon(MinusSignIcon, "Minus")
export const Moon01 = createIcon(Moon02Icon, "Moon01")
export const Paperclip = createIcon(Attachment01Icon, "Paperclip")
export const Pin02 = createIcon(PinIcon, "Pin02")
export const Play = createIcon(PlayIcon, "Play")
export const Plus = createIcon(PlusSignIcon, "Plus")
export const PresentationChart01 = createIcon(
  PresentationBarChart01Icon,
  "PresentationChart01"
)
export const RefreshCcw02 = createIcon(RefreshIcon, "RefreshCcw02")
export const Scales01 = createIcon(BalanceScaleIcon, "Scales01")
export const Scissors01 = createIcon(Scissor01Icon, "Scissors01")
export const SearchLg = createIcon(Search01Icon, "SearchLg")
export const Send01 = createIcon(SentIcon, "Send01")
export const Settings01 = createIcon(Settings01Icon, "Settings01")
export const Share04 = createIcon(Share08Icon, "Share04")
export const Shield01 = createIcon(Shield01Icon, "Shield01")
export const Star01 = createIcon(StarIcon, "Star01")
export const Stars01 = createIcon(SparklesIcon, "Stars01")
export const Sun = createIcon(Sun03Icon, "Sun")
export const SwitchHorizontal01 = createIcon(
  ArrowDataTransferHorizontalIcon,
  "SwitchHorizontal01"
)
export const TerminalSquare = createIcon(
  ComputerTerminal01Icon,
  "TerminalSquare"
)
export const Trash01 = createIcon(Delete02Icon, "Trash01")
export const UploadCloud01 = createIcon(CloudUploadIcon, "UploadCloud01")
export const UploadCloud02 = createIcon(CloudUploadIcon, "UploadCloud02")
export const User01 = createIcon(UserIcon, "User01")
export const UserCheck01 = createIcon(UserCheck01Icon, "UserCheck01")
export const Users01 = createIcon(UserGroupIcon, "Users01")
export const VolumeMax = createIcon(VolumeHighIcon, "VolumeMax")
export const VolumeX = createIcon(VolumeMute01Icon, "VolumeX")
export const X = createIcon(Cancel01Icon, "X")
export const XCircle = createIcon(CancelCircleIcon, "XCircle")
export const XClose = createIcon(Cancel01Icon, "XClose")
