import {
	NodeApiError,
	NodeConnectionTypes,
	NodeOperationError,
	type IDataObject,
	type IExecuteFunctions,
	type ILoadOptionsFunctions,
	type INodeExecutionData,
	type INodePropertyOptions,
	type INodeType,
	type INodeTypeDescription,
	type JsonObject,
} from 'n8n-workflow';
import {
	createPost,
	deletePost,
	findSlot,
	listChannels,
	listPosts,
	uploadFromUrl,
} from './GenericFunctions';

export class PulsePost implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'PulsePost',
		name: 'pulsePost',
		icon: { light: 'file:pulsepost.svg', dark: 'file:pulsepost.svg' },
		group: ['output'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Schedule, draft and publish social media posts with PulsePost',
		defaults: { name: 'PulsePost' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'pulsePostApi', required: true }],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Channel', value: 'channel' },
					{ name: 'Media', value: 'media' },
					{ name: 'Post', value: 'post' },
				],
				default: 'post',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['post'] } },
				options: [
					{
						name: 'Create',
						value: 'create',
						action: 'Create a post',
						description: 'Create a draft, scheduled or instant post on one or more channels',
					},
					{
						name: 'Delete',
						value: 'delete',
						action: 'Delete a post',
						description: 'Delete a post that has not been published yet',
					},
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many posts',
						description: 'List posts in a date range',
					},
				],
				default: 'create',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['channel'] } },
				options: [
					{
						name: 'Find Free Slot',
						value: 'findSlot',
						action: 'Find the next free time slot',
						description: 'Get the next free posting time of a channel',
					},
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many channels',
						description: 'List connected social channels',
					},
				],
				default: 'getAll',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['media'] } },
				options: [
					{
						name: 'Upload From URL',
						value: 'uploadFromUrl',
						action: 'Upload media from a URL',
						description: 'Import an image or video from a public URL into the media library',
					},
				],
				default: 'uploadFromUrl',
			},
			// Post: create
			{
				displayName: 'Channel Names or IDs',
				name: 'channels',
				type: 'multiOptions',
				typeOptions: { loadOptionsMethod: 'getChannels' },
				required: true,
				default: [],
				displayOptions: { show: { resource: ['post'], operation: ['create'] } },
				description:
					'Channels to post to. Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'Content',
				name: 'content',
				type: 'string',
				typeOptions: { rows: 5 },
				required: true,
				default: '',
				displayOptions: { show: { resource: ['post'], operation: ['create'] } },
				description: 'Text of the post',
			},
			{
				displayName: 'Post Type',
				name: 'postType',
				type: 'options',
				options: [
					{
						name: 'Draft',
						value: 'draft',
						description: 'Save to the calendar as a draft for review',
					},
					{
						name: 'Schedule',
						value: 'schedule',
						description: 'Publish automatically at the chosen date',
					},
					{ name: 'Publish Now', value: 'now', description: 'Publish right away' },
				],
				default: 'draft',
				required: true,
				displayOptions: { show: { resource: ['post'], operation: ['create'] } },
			},
			{
				displayName: 'Additional Fields',
				name: 'additionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { resource: ['post'], operation: ['create'] } },
				options: [
					{
						displayName: 'Comments (Thread)',
						name: 'comments',
						type: 'string',
						typeOptions: { multipleValues: true },
						default: [],
						description: 'Follow-up messages posted as replies or a thread under the main post',
					},
					{
						displayName: 'Date',
						name: 'date',
						type: 'dateTime',
						default: '',
						description: 'When to publish. Leave empty to use the current time.',
					},
					{
						displayName: 'Media URLs',
						name: 'mediaUrls',
						type: 'string',
						typeOptions: { multipleValues: true },
						default: [],
						description:
							'Public image or video URLs to attach. They are imported into the media library first.',
					},
					{
						displayName: 'Provider Settings (JSON)',
						name: 'settings',
						type: 'json',
						default: '{}',
						description:
							'Extra per-network settings, for example {"title":"My video"} for YouTube or {"board":"..."} for Pinterest. Applied to every selected channel.',
					},
					{
						displayName: 'Shorten Links',
						name: 'shortLink',
						type: 'boolean',
						default: false,
						description: 'Whether to shorten links in the post',
					},
					{
						displayName: 'Tags',
						name: 'tags',
						type: 'string',
						typeOptions: { multipleValues: true },
						default: [],
						description: 'Calendar tags for the post',
					},
				],
			},
			// Post: delete
			{
				displayName: 'Delete By',
				name: 'deleteBy',
				type: 'options',
				options: [
					{ name: 'Post ID', value: 'id' },
					{ name: 'Group ID', value: 'group' },
				],
				default: 'id',
				required: true,
				displayOptions: { show: { resource: ['post'], operation: ['delete'] } },
				description: 'A group holds the same post across several channels',
			},
			{
				displayName: 'ID',
				name: 'postId',
				type: 'string',
				required: true,
				default: '',
				displayOptions: { show: { resource: ['post'], operation: ['delete'] } },
			},
			// Post: getAll
			{
				displayName: 'Start Date',
				name: 'startDate',
				type: 'dateTime',
				required: true,
				default: '',
				displayOptions: { show: { resource: ['post'], operation: ['getAll'] } },
			},
			{
				displayName: 'End Date',
				name: 'endDate',
				type: 'dateTime',
				required: true,
				default: '',
				displayOptions: { show: { resource: ['post'], operation: ['getAll'] } },
			},
			{
				displayName: 'Additional Fields',
				name: 'getAllFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { resource: ['post'], operation: ['getAll'] } },
				options: [
					{
						displayName: 'Channel Name or ID',
						name: 'channelFilter',
						type: 'options',
						typeOptions: { loadOptionsMethod: 'getChannelsWithAll' },
						default: '',
						description:
							'Only return posts of this channel. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
					},
				],
			},
			// Channel: findSlot
			{
				displayName: 'Channel Name or ID',
				name: 'channelId',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getChannels' },
				required: true,
				default: '',
				displayOptions: { show: { resource: ['channel'], operation: ['findSlot'] } },
				description:
					'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
			},
			// Media
			{
				displayName: 'URL',
				name: 'url',
				type: 'string',
				required: true,
				default: '',
				placeholder: 'https://example.com/image.png',
				displayOptions: { show: { resource: ['media'], operation: ['uploadFromUrl'] } },
			},
		],
	};

	methods = {
		loadOptions: {
			async getChannels(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const channels = await listChannels.call(this);
				return channels
					.filter((c) => !c.disabled)
					.map((c) => ({ name: `${c.name} (${c.identifier})`, value: c.id }));
			},
			async getChannelsWithAll(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const channels = await listChannels.call(this);
				return [
					{ name: 'All Channels', value: '' },
					...channels.map((c) => ({ name: `${c.name} (${c.identifier})`, value: c.id })),
				];
			},
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;
				let response: IDataObject | IDataObject[] | undefined;

				if (resource === 'channel' && operation === 'getAll') {
					response = await listChannels.call(this);
				} else if (resource === 'channel' && operation === 'findSlot') {
					response = await findSlot.call(this, this.getNodeParameter('channelId', i) as string);
				} else if (resource === 'media' && operation === 'uploadFromUrl') {
					response = await uploadFromUrl.call(this, this.getNodeParameter('url', i) as string);
				} else if (resource === 'post' && operation === 'getAll') {
					// Older workflows (1.0.x) stored channelFilter at the top level
					const filters = this.getNodeParameter('getAllFields', i, {}) as IDataObject;
					const channel =
						(filters.channelFilter as string) ||
						(this.getNodeParameter('channelFilter', i, '') as string);
					let posts = await listPosts.call(
						this,
						new Date(this.getNodeParameter('startDate', i) as string),
						new Date(this.getNodeParameter('endDate', i) as string),
					);
					if (channel) {
						posts = posts.filter((p) => {
							const integ = p.integration as IDataObject | undefined;
							const targets = (p.targets as IDataObject[] | undefined) || [];
							return integ?.id === channel || targets.some((t) => t.channelId === channel);
						});
					}
					response = posts;
				} else if (resource === 'post' && operation === 'delete') {
					const by = this.getNodeParameter('deleteBy', i) as string;
					response = await deletePost.call(
						this,
						this.getNodeParameter('postId', i) as string,
						by === 'group',
					);
				} else if (resource === 'post' && operation === 'create') {
					const channels = this.getNodeParameter('channels', i) as string[];
					const extra = this.getNodeParameter('additionalFields', i, {}) as IDataObject;
					// Date lives in Additional Fields since 1.0.2; fall back to the top-level value of older workflows
					const dateParam =
						(extra.date as string) || (this.getNodeParameter('date', i, '') as string);
					if (!channels.length) {
						throw new NodeOperationError(this.getNode(), 'Select at least one channel', {
							itemIndex: i,
						});
					}
					let settings: IDataObject = {};
					if (extra.settings) {
						try {
							settings =
								typeof extra.settings === 'string'
									? (JSON.parse(extra.settings as string) as IDataObject)
									: (extra.settings as IDataObject);
						} catch {
							throw new NodeOperationError(this.getNode(), 'Provider Settings must be valid JSON', {
								itemIndex: i,
							});
						}
					}
					response = await createPost.call(this, {
						channelIds: channels,
						content: this.getNodeParameter('content', i) as string,
						type: this.getNodeParameter('postType', i) as string,
						date: dateParam ? new Date(dateParam).toISOString() : new Date().toISOString(),
						mediaUrls: (extra.mediaUrls as string[]) || [],
						comments: (extra.comments as string[]) || [],
						settings,
						tags: (extra.tags as string[]) || [],
						shortLink: Boolean(extra.shortLink),
					});
				} else {
					throw new NodeOperationError(
						this.getNode(),
						`Unsupported operation ${resource}:${operation}`,
						{ itemIndex: i },
					);
				}

				const out = Array.isArray(response) ? response : [response];
				for (const entry of out) {
					returnData.push({ json: (entry ?? {}) as IDataObject, pairedItem: { item: i } });
				}
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
					continue;
				}
				if (error instanceof NodeOperationError) {
					throw new NodeOperationError(this.getNode(), error.message, { itemIndex: i });
				}
				throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i });
			}
		}
		return [returnData];
	}
}
