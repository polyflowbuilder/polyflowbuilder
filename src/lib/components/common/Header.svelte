<script lang="ts">
  import Fa from 'svelte-fa';
  import { page } from '$app/stores';
  import { resolve } from '$app/paths';
  import { welcomeModalOpen } from '$lib/client/stores/modalStateStore';
  import { faGithub, faDiscord } from '@fortawesome/free-brands-svg-icons';
  import { goto, invalidateAll } from '$app/navigation';
  import { faBars, faDoorOpen, faUserTimes, faSignOutAlt } from '@fortawesome/free-solid-svg-icons';
  import { PUBLIC_PFB_DISCORD_LINK, PUBLIC_PFB_GITHUB_LINK } from '$env/static/public';

  async function logout(deleteAcc = false) {
    try {
      if (
        deleteAcc &&
        !confirm('Are you sure you want to delete your account? This cannot be undone!')
      ) {
        return;
      }

      const res = await fetch(`/api/auth/login${deleteAcc ? '?deleteAcc=1' : ''}`, {
        method: 'DELETE'
      });

      switch (res.status) {
        // both of these will do a redirect
        case 200:
        case 400: {
          await goto(resolve('/'));
          await invalidateAll();
          break;
        }
        case 500: {
          throw new Error('Internal Server Error.');
        }
      }
    } catch (error) {
      alert(
        'An error occurred while trying to log out. Please save your data and refresh the page, or file a bug report if this persists. Error: ' +
          (error as Error).message
      );
    }
  }
</script>

<header class="navbar px-0 shadow-md bg-gray-100 text-neutral-content z-10">
  <div class="flex px-2 mx-2 items-center">
    <div class="dropdown lg:hidden">
      <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
      <label
        tabindex="0"
        class="btn btn-lg bg-gray-100 hover:bg-gray-300 border-none text-gray-600 mr-2"
      >
        <Fa icon={faBars} scale={1.25} />
      </label>
      <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
      <ul tabindex="0" class="menu dropdown-content mt-2 p-2 shadow-sm bg-base-100 w-52">
        <li class="text-gray-600">
          <a href={resolve('/about')} class="relative">About</a>
        </li>
        <li class="text-gray-600">
          <a href={resolve('/feedback')} class="relative">Submit Feedback</a>
        </li>
        <li class="text-gray-600">
          <a href={PUBLIC_PFB_DISCORD_LINK} rel="external" class="relative">Discord Server</a>
        </li>
        <li class="text-gray-600">
          <a href={PUBLIC_PFB_GITHUB_LINK} rel="external" class="relative">GitHub Repository</a>
        </li>
      </ul>
    </div>

    <a href={resolve('/')}
      ><img src="/assets/logo.png" alt="PolyFlowBuilder logo" width="235" height="65" /></a
    >
  </div>
  <div class="flex-1">
    <div class="items-stretch hidden lg:flex px-2 mx-2">
      <a href={resolve('/about')} class="text-gray-600 btn btn-ghost btn-lg mr-2"> About </a>
      <a href={resolve('/feedback')} class="text-gray-600 btn btn-ghost btn-lg mr-2">
        Submit Feedback
      </a>
    </div>
  </div>
  <div class="flex">
    <div class="hidden lg:inline">
      <a
        href={PUBLIC_PFB_DISCORD_LINK}
        rel="external"
        target="_blank"
        class="btn btn-lg btn-ghost rounded-full hover:bg-gray-300 text-gray-600 transition"
      >
        <Fa icon={faDiscord} scale={1.8} />
      </a>
      <a
        href={PUBLIC_PFB_GITHUB_LINK}
        rel="external"
        target="_blank"
        class="mr-2 btn btn-lg btn-ghost rounded-full hover:bg-gray-300 text-gray-600 transition"
      >
        <Fa icon={faGithub} scale={1.8} />
      </a>
    </div>
    {#if $page.data.session}
      <div class="dropdown dropdown-end">
        <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
        <!-- svelte-ignore a11y-label-has-associated-control -->
        <label tabindex="0" class="avatar">
          <div class="avatar-style">
            <img
              src={`https://ui-avatars.com/api/?name=${$page.data.session.username}`}
              alt="user"
            />
          </div>
        </label>
        <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
        <ul
          tabindex="0"
          class="mt-1 p-2 shadow-sm menu menu-compact dropdown-content bg-base-100 w-56"
        >
          <li class="text-gray-800 pointer-events-none">
            <div class="w-52">
              <p class="overflow-hidden text-ellipsis m-auto font-semibold text-md">
                {$page.data.session.username}
              </p>
            </div>
          </li>
          <div class="divider m-0 p-0"></div>
          <li class="text-gray-800">
            <a href="#" class="relative" on:click|preventDefault={() => logout()}>
              Log Out
              <Fa icon={faSignOutAlt} class="right-4 absolute text-green-500" />
            </a>
          </li>
          <li class="text-gray-800">
            <a href="#" class="relative" on:click|preventDefault={() => logout(true)}>
              Delete Account
              <Fa icon={faUserTimes} class="right-3 absolute text-red-500" />
            </a>
          </li>
          <div class="divider m-0 p-0"></div>
          <li class="text-gray-800">
            <a href="#" class="relative" on:click|preventDefault={() => ($welcomeModalOpen = true)}>
              View Welcome Message
              <Fa icon={faDoorOpen} class="right-4 absolute" />
            </a>
          </li>
        </ul>
      </div>
    {:else}
      <a href={resolve('/login')} class="btn btn-outline btn-neutral btn-lg mr-3"> Sign In </a>
      <a href={resolve('/register')} class="btn btn-outline btn-accent btn-lg mr-4">
        Create Account
      </a>
    {/if}
  </div>
</header>

<style>
  @reference '$src/routes/layout.css';

  .avatar-style {
    @apply w-8 xxs:w-10 mr-4 mt-1 xxs:ml-2 rounded-full ring-gray-300 hover:ring-gray-400 ring-offset-1 transition hover:cursor-pointer;

    /* copy-pasted style for 'ring-4' except we want 3px instead of 4px for ring thickness */
    /* so this is like a "ring-3" */
    --tw-ring-shadow: var(--tw-ring-inset,) 0 0 0 calc(3px + var(--tw-ring-offset-width))
      var(--tw-ring-color, currentcolor);
    box-shadow:
      var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow),
      var(--tw-ring-shadow), var(--tw-shadow);
  }
</style>
