import {
	NodeConnectionTypes,
	type IDataObject,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
	type IPollFunctions,
} from 'n8n-workflow';
import { listPosts } from './GenericFunctions';

export class PulsePostTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'PulsePost Trigger',
		name: 'pulsePostTrigger',
		icon: { light: 'file:pulsepost.svg', dark: 'file:pulsepost.svg' },
		group: ['trigger'],
		version: 1,
		description: 'Starts the workflow when a PulsePost post is published or fails',
		subtitle: '={{$parameter["event"]}}',
		defaults: { name: 'PulsePost Trigger' },
		polling: true,
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'pulsePostApi', required: true }],
		properties: [
			{
				displayName: 'Event',
				name: 'event',
				type: 'options',
				options: [
					{ name: 'Post Published', value: 'PUBLISHED' },
					{ name: 'Post Failed', value: 'ERROR' },
				],
				default: 'PUBLISHED',
			},
		],
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const event = this.getNodeParameter('event') as string;
		const staticData = this.getWorkflowStaticData('node') as IDataObject;
		const seen = new Set<string>((staticData.seen as string[]) || []);
		const now = new Date();
		const start = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
		const posts = (await listPosts.call(this, start, now)).filter((p) => p.state === event);
		const firstRun = staticData.seen === undefined;
		const fresh = posts.filter((p) => !seen.has(p.id as string));
		for (const p of posts) seen.add(p.id as string);
		staticData.seen = Array.from(seen).slice(-2000);
		if (this.getMode() === 'manual') {
			return posts.length ? [this.helpers.returnJsonArray(posts.slice(0, 1))] : null;
		}
		if (firstRun || !fresh.length) return null;
		return [this.helpers.returnJsonArray(fresh)];
	}
}
