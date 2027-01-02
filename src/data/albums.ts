import albumsData from "./albums.json";
import { dateLocale } from "@/i18n/client";

export interface Photo {
    src: string;
    variant: '1x1' | '4x3' | '4x5' | '9x16';
    title?: string;
    description?: string;
    /** 单图日期（可选）；缺省时相册页用相册日期派生年份筛选 */
    date?: string;
}

export interface AlbumItem {
    id: string;
    date: string;
    event: string;
    title: string;
    description?: string;
    icon?: string;
    photos?: Photo[];
}

export function generateAlbumId(): string {
    return crypto.randomUUID().slice(0, 8)
}

export const albums: AlbumItem[] = albumsData as AlbumItem[];

export const formattedDate = (date: string, formatOpts?: Intl.DateTimeFormatOptions) => {
    return new Date(date).toLocaleDateString(dateLocale(), formatOpts || {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
};
