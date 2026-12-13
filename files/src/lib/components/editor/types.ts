export interface DocumentLayoutSettings {
	showHeader?: boolean;
	showDivider?: boolean;
	headerLeft?: string;
	headerRight?: string;
	titleAlignment?: 'left' | 'center';
	showSectionCode?: boolean;
	customSectionCode?: string;
	showFooter?: boolean;
	footerLeft?: string;
	pageNumberFormat?: 'arabic' | 'roman' | 'hal' | 'halaman';
	pageNumberPosition?: 'right' | 'center' | 'left';
	startPageNumber?: number | null;
	columnCount?: 1 | 2;
	// Page Setup (Paper Size, Orientation, Margins, Page Color)
	paperSize?: 'a4' | 'letter' | 'folio' | 'legal' | 'a3';
	orientation?: 'portrait' | 'landscape';
	margins?: {
		top: number;
		bottom: number;
		left: number;
		right: number;
	};
	pageColor?: string;
	// Pagination Section Zones
	sectionZone?: 'front_matter' | 'main_body' | 'back_matter';
	differentFirstPage?: boolean;
	differentOddEven?: boolean;
	// Watermark
	watermarkEnabled?: boolean;
	watermarkType?: 'text' | 'image';
	watermarkText?: string;
	watermarkColor?: string;
	watermarkOpacity?: number;
	watermarkRotation?: number;
	watermarkFontSize?: number;
	watermarkImageUrl?: string;
}

export const defaultDocumentLayoutSettings: DocumentLayoutSettings = {
	showHeader: true,
	showDivider: true,
	headerLeft: '',
	headerRight: '',
	titleAlignment: 'left',
	showSectionCode: false,
	customSectionCode: undefined,
	showFooter: true,
	footerLeft: '',
	pageNumberFormat: 'arabic',
	pageNumberPosition: 'right',
	startPageNumber: null,
	columnCount: 1,
	paperSize: 'a4',
	orientation: 'portrait',
	margins: {
		top: 2.54,
		bottom: 2.54,
		left: 2.54,
		right: 2.54
	},
	pageColor: '#ffffff',
	sectionZone: 'main_body',
	differentFirstPage: true,
	differentOddEven: false,
	watermarkEnabled: false,
	watermarkType: 'text',
	watermarkText: 'DRAFT',
	watermarkColor: '#64748b',
	watermarkOpacity: 0.12,
	watermarkRotation: -45,
	watermarkFontSize: 68,
	watermarkImageUrl: ''
};

