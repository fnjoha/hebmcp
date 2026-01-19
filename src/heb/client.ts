import { createHash } from "crypto";

type GraphQLRequest = {
  operationName: string;
  query: string;
  variables: Record<string, unknown>;
};

type GraphQLResponse<T> = {
  data?: T;
  errors?: Array<{ message: string }>;
};

type HebClientOptions = {
  endpoint?: string;
  cookieHeader: string;
  fetchFn?: typeof fetch;
};

function buildPersistedQueryHash(query: string) {
  return createHash("sha256").update(query).digest("hex");
}

export function createHebClient(options: HebClientOptions) {
  const endpoint = options.endpoint ?? "https://www.heb.com/graphql";
  const fetchFn = options.fetchFn ?? fetch;

  return {
    async request<T>(body: GraphQLRequest): Promise<GraphQLResponse<T>> {
      const payload = {
        ...body,
        extensions: {
          persistedQuery: {
            version: 1,
            sha256Hash: buildPersistedQueryHash(body.query)
          }
        }
      };

      const response = await fetchFn(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: options.cookieHeader
        },
        body: JSON.stringify(payload)
      });

      if (response.status === 401 || response.status === 403) {
        throw new Error("unauthorized");
      }
      if (response.status === 429) {
        throw new Error("rate limited");
      }
      if (!response.ok) {
        const text = await response.text();
        throw new Error(`HEB API error ${response.status}: ${text.slice(0, 200)}`);
      }

      const payloadJson = (await response.json()) as GraphQLResponse<T>;
      if (payloadJson.errors && payloadJson.errors.length > 0) {
        throw new Error(payloadJson.errors[0].message);
      }
      return payloadJson;
    }
  };
}
