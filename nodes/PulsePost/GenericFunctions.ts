import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	IPollFunctions,
} from 'n8n-workflow';

type Ctx = IExecuteFunctions | ILoadOptionsFunctions | IPollFunctions;

/**
 * PulsePost runs two API generations. Keys that start with "pp_" belong to the
 * current platform (REST under /api/v1, Bearer auth). Other keys use the classic
 * public API (/api/public/v1). Every operation below is mapped for both, so a
 * workflow keeps working whichever server the workspace lives on.
 */
export const V1_DEFAULT = 'https://nindzia.com/api/public/v1';
export const V2_DEFAULT = 'https://v2.nindzia.com/api/v1';

async function flavor(this: Ctx): Promise<{ v2: boolean; baseUrl: string }> {
	const credentials = await this.getCredentials('pulsePostApi');
	const v2 = String(credentials.apiKey || '').startsWith('pp_');
	const custom = String(credentials.baseUrl || '').trim();
	const baseUrl = (custom || (v2 ? V2_DEFAULT : V1_DEFAULT)).replace(/\/+$/, '');
	return { v2, baseUrl };
}

export async function pulsePostRequest(
	this: Ctx,
	method: IHttpRequestMethods,
	endpoint: string,
	body?: IDataObject,
	qs?: IDataObject,
): Promise<IDataObject & IDataObject[]> {
	const { baseUrl } = await flavor.call(this);
	const options: IHttpRequestOptions = {
		method,
		url: `${baseUrl}${endpoint}`,
		json: true,
		headers: { Accept: 'application/json' },
	};
	if (body && Object.keys(body).length) options.body = body;
	if (qs && Object.keys(qs).length) options.qs = qs;
	return (await this.helpers.httpRequestWithAuthentication.call(
		this,
		'pulsePostApi',
		options,
	)) as IDataObject & IDataObject[];
}

export interface Channel extends IDataObject {
	id: string;
	name: string;
	identifier: string;
	disabled: boolean;
}

export async function listChannels(this: Ctx): Promise<Channel[]> {
	const { v2 } = await flavor.call(this);
	if (v2) {
		const res = await pulsePostRequest.call(this, 'GET', '/channels');
		return ((res.channels as IDataObject[]) || []).map((c) => ({
			...c,
			id: c.id as string,
			name: (c.name as string) || (c.username as string) || (c.provider as string),
			identifier: c.provider as string,
			picture: c.avatarUrl,
			profile: c.profileUrl,
			disabled: c.status !== 'ACTIVE',
		}));
	}
	const res = await pulsePostRequest.call(this, 'GET', '/integrations');
	return (res as IDataObject[]).map((c) => ({
		...c,
		id: c.id as string,
		name: c.name as string,
		identifier: c.identifier as string,
		disabled: Boolean(c.disabled),
	}));
}

export async function uploadFromUrl(this: Ctx, url: string): Promise<IDataObject> {
	const { v2 } = await flavor.call(this);
	if (v2) {
		const m = await pulsePostRequest.call(this, 'POST', '/media', { url });
		return { ...m, path: m.url };
	}
	return await pulsePostRequest.call(this, 'POST', '/upload-from-url', { url });
}

export function normalizeState(p: IDataObject): IDataObject {
	const raw = String(p.state || p.status || '');
	const map: Record<string, string> = { SCHEDULED: 'QUEUE', FAILED: 'ERROR', PARTIAL: 'ERROR' };
	return { ...p, state: map[raw] || raw };
}

export async function listPosts(this: Ctx, start: Date, end: Date): Promise<IDataObject[]> {
	const { v2 } = await flavor.call(this);
	if (v2) {
		const res = await pulsePostRequest.call(this, 'GET', '/posts', undefined, {
			from: start.toISOString(),
			to: end.toISOString(),
		});
		return ((res.posts as IDataObject[]) || []).map(normalizeState);
	}
	const res = await pulsePostRequest.call(this, 'GET', '/posts', undefined, {
		startDate: start.toISOString(),
		endDate: end.toISOString(),
	});
	return (((res && (res.posts as IDataObject[])) || res || []) as IDataObject[]).map(
		normalizeState,
	);
}

export async function deletePost(this: Ctx, id: string, byGroup: boolean): Promise<IDataObject> {
	const { v2 } = await flavor.call(this);
	if (v2) return await pulsePostRequest.call(this, 'DELETE', `/posts/${encodeURIComponent(id)}`);
	const path = byGroup
		? `/posts/group/${encodeURIComponent(id)}`
		: `/posts/${encodeURIComponent(id)}`;
	const res = await pulsePostRequest.call(this, 'DELETE', path);
	return res || { deleted: true, id };
}

export async function findSlot(this: Ctx, channelId: string): Promise<IDataObject[]> {
	const { v2 } = await flavor.call(this);
	if (v2) {
		// The current platform picks slots on its own; suggest the next quarter hour.
		const d = new Date(Date.now() + 15 * 60_000);
		d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0);
		return [{ date: d.toISOString() }];
	}
	const res = await pulsePostRequest.call(
		this,
		'GET',
		`/find-slot/${encodeURIComponent(channelId)}`,
	);
	return Array.isArray(res) ? res : [res];
}

export interface NewPost {
	channelIds: string[];
	content: string;
	type: string;
	date: string;
	mediaUrls: string[];
	comments: string[];
	settings: IDataObject;
	tags: string[];
	shortLink: boolean;
}

export async function createPost(this: Ctx, p: NewPost): Promise<IDataObject[]> {
	const { v2 } = await flavor.call(this);
	const channels = await listChannels.call(this);
	const media: IDataObject[] = [];
	for (const url of p.mediaUrls.filter(Boolean)) media.push(await uploadFromUrl.call(this, url));
	for (const id of p.channelIds) {
		if (!channels.find((c) => c.id === id))
			throw new Error(`Channel ${id} was not found in this workspace`);
	}
	if (v2) {
		const overrides: IDataObject = {};
		if (Object.keys(p.settings).length)
			for (const id of p.channelIds) overrides[id] = { settings: p.settings };
		const res = await pulsePostRequest.call(this, 'POST', '/posts', {
			body: p.content,
			mediaIds: media.map((m) => m.id),
			thread: p.comments.filter(Boolean).map((text) => ({ text, mediaIds: [] })),
			channelIds: p.channelIds,
			overrides,
			scheduledAt: p.date,
			mode: p.type,
		});
		return [{ ...res, postId: res.id }];
	}
	const value: IDataObject[] = [
		{ content: p.content, image: media.map((m) => ({ id: m.id, path: m.path })) },
	];
	for (const c of p.comments.filter(Boolean)) value.push({ content: c, image: [] });
	const res = await pulsePostRequest.call(this, 'POST', '/posts', {
		type: p.type,
		shortLink: p.shortLink,
		date: p.date,
		tags: p.tags.filter(Boolean).map((t) => ({ value: t, label: t })),
		posts: p.channelIds.map((id) => ({
			integration: { id },
			value,
			settings: { ...p.settings, __type: channels.find((c) => c.id === id)!.identifier },
		})),
	});
	return res as IDataObject[];
}
