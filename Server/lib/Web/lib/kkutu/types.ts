/**
 * Rule the words! KKuTu Online
 * Copyright (C) 2017 JJoriping(op@jjo.kr)
 * 
 * TypeScript Type Definitions
 */


export interface UserProfile {
    title?: string;
    name?: string;
    image?: string;
    [key: string]: any;
}

export interface UserData {
    id?: string;
    profile?: UserProfile;
    data?: {
        score: number;
        [key: string]: any;
    };
    [key: string]: any;
}

export interface RoomOptions {
    free?: boolean;
    unknownword?: boolean;
    mission?: boolean;
    dueum?: boolean;
    proverb?: boolean;
    [key: string]: any;
}

export interface GameRoom {
    id: number | string;
    title: string;
    mode: number | string;
    round: number;
    time: number;
    limit: number;
    opts: RoomOptions;
    gaming?: boolean;
    game?: any;
    [key: string]: any;
}

export interface SoundItem {
    key: string;
    value: string;
    audio?: HTMLAudioElement;
    startedAt?: number;
    stop?: () => void;
}

export interface RuleModule {
    roundReady?: (data: any, spec?: boolean) => void;
    turnStart?: (data: any, spec?: boolean) => void;
    turnGoing?: () => void;
    turnEnd?: (id: string, data: any) => void;
    turnHint?: (data: any) => void;
    turnSpecial?: (data: any) => void;
    drawDisplay?: () => void;
    [key: string]: any;
}

export interface WebSocketPacket {
    type: string;
    data?: any;
    toMaster?: boolean;
    [key: string]: any;
}
