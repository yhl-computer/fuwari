<script lang="ts">
import type { SearchResult } from "@/global";
import { url } from "@utils/url-utils.ts";
import Icon from "@iconify/svelte";

let keyword = "";
let result: SearchResult[] = [];
let isSearching = false;
let pagefindLoaded = false;
let initialized = false;

const fakeResult: SearchResult[] = [
    {
        url: url("/"),
        meta: {
            title: "This Is a Fake Search Result",
        },
        excerpt:
            "Because the search cannot work in the <mark>dev</mark> environment.",
    },
    {
        url: url("/"),
        meta: {
            title: "If You Want to Test the Search",
        },
        excerpt: "Try running <mark>npm build && npm preview</mark> instead.",
    },
];

const search = async (keyword: string): Promise<void> => {
    if (!keyword) {
        result = [];
        return;
    }

    if (!initialized) {
        return;
    }

    isSearching = true;

    try {
        let searchResults: SearchResult[];

        if (import.meta.env.PROD && pagefindLoaded && window.pagefind) {
            const response = await window.pagefind.search(keyword);
            searchResults = await Promise.all(
                response.results.map((item) => item.data()),
            );
        } else if (import.meta.env.DEV) {
            searchResults = fakeResult;
        } else {
            searchResults = [];
            console.error("Pagefind is not available in production environment.");
        }

        result = searchResults;
    } catch (error) {
        console.error("Search error:", error);
        result = [];
    } finally {
        isSearching = false;
    }
};

const init = () => {
    initialized = true;
    pagefindLoaded = 
        typeof window !== "undefined" &&
        !!window.pagefind &&
        typeof window.pagefind.search === "function";
    
    console.log("Pagefind status on init (SearchResults):", pagefindLoaded);
    
    // Get query from URL and perform search
    const params = new URLSearchParams(window.location.search);
    const query = params.get("q");
    if (query) {
        keyword = query;
        search(query);
    }
};

// Initialize the component
if (import.meta.env.DEV) {
    console.log(
        "Pagefind is not available in development mode. Using mock data.",
    );
    init();
} else {
    document.addEventListener("pagefindready", () => {
        console.log("Pagefind ready event received (SearchResults).");
        init();
    });
    document.addEventListener("pagefindloaderror", () => {
        console.warn("Pagefind load error (SearchResults).");
        init(); // Initialize with pagefindLoaded as false
    });

    // Fallback in case events are not caught or pagefind is already loaded by the time this script runs
    setTimeout(() => {
        if (!initialized) {
            console.log("Fallback: Initializing search results after timeout.");
            init();
        }
    }, 2000); // Adjust timeout as needed
}
</script>

<div class="search-results">
    {#if isSearching}
        <div class="text-center py-12">
            <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p class="mt-4 text-gray-600 dark:text-gray-300">Searching...</p>
        </div>
    {:else if result.length > 0}
        <p class="text-gray-600 dark:text-gray-300 mb-4">Found {result.length} result{result.length > 1 ? 's' : ''}</p>
        <div class="space-y-4">
            {#each result as item}
                <a href={item.url}
                   class="block rounded-xl p-4 hover:bg-[var(--btn-plain-bg-hover)] active:bg-[var(--btn-plain-bg-active)] transition-all"
                >
                    <div class="flex items-center justify-between mb-2">
                        <h2 class="text-xl font-semibold text-[var(--fg)] group-hover:text-[var(--primary)] transition-colors">
                            {item.meta.title}
                        </h2>
                        <Icon icon="fa6-solid:chevron-right" class="text-[0.75rem] text-[var(--primary)]"></Icon>
                    </div>
                    <div class="text-sm text-[var(--fg-50)]">
                        {@html item.excerpt}
                    </div>
                </a>
            {/each}
        </div>
    {:else if keyword}
        <div class="text-center py-12">
            <p class="text-gray-600 dark:text-gray-300">No results found for "{keyword}"</p>
        </div>
    {/if}
</div>