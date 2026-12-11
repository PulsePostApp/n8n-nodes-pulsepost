import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class PulsePostApi implements ICredentialType {
	name = 'pulsePostApi';

	displayName = 'PulsePost API';

	icon: Icon = { light: 'file:../icons/pulsepost.svg', dark: 'file:../icons/pulsepost.dark.svg' };

	documentationUrl = 'https://nindzia.com/connect/n8n';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Your workspace API key. In PulsePost open Settings → Public API and copy the key.',
		},
		{
			displayName: 'API Base URL',
			name: 'baseUrl',
			type: 'string',
			default: '',
			placeholder: 'https://nindzia.com/api/public/v1',
			description:
				'Leave empty: the right server is picked from your key. Set it only if PulsePost support gave you a different address.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization:
					'={{$credentials.apiKey.startsWith("pp_") ? "Bearer " + $credentials.apiKey : $credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL:
				'={{$credentials.baseUrl || ($credentials.apiKey.startsWith("pp_") ? "https://v2.nindzia.com/api/v1" : "https://nindzia.com/api/public/v1")}}',
			url: '={{$credentials.apiKey.startsWith("pp_") ? "/channels" : "/is-connected"}}',
			method: 'GET',
		},
	};
}
