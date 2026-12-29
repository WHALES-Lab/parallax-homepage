// A small, local subset of the Parallax CLI. No input leaves the browser.
function createTerminal(panel, contextCommand, actionCommand) {
  const answer = document.querySelector('#' + panel + ' .answer');
  const shell = document.querySelector('#console').content.firstElementChild.cloneNode(true);
  const heading = answer.querySelector('h3');
  const question = heading.textContent;
  const result = answer.querySelector('[aria-live]');
  const reply = shell.querySelector('.reply');
  const line = shell.querySelector('.command-line span:last-child');
  const input = shell.querySelector('input');
  const shortcuts = shell.querySelector('.commands');
  const history = [];
  let saved = '', index = 0, context, active = actionCommand;
  const message = document.createElement('div');
  message.className = 'output';
  heading.replaceWith(shell);
  result.removeAttribute('aria-live');
  reply.append(result, message);
  const network = panel === 'network';
  const hint = network ? 'Count neighbors' : 'Summarize this passage';
  const commands = [
    [contextCommand, network ? 'Inspect the selected node' : 'Read the selected highlight'],
    [actionCommand + ' ' + hint, network ? 'Show its connections' : 'Suggest a use in the review'],
    ['/help', 'List demo commands']
  ];

  function run(value) {
    const query = value.trim() || '/help';
    const [command, ...args] = query.toLowerCase().split(/\s+/);
    line.textContent = query;
    result.hidden = true;
    message.hidden = false;
    const request = command === actionCommand ? args.join(' ') || hint : query;
    const forms = [question, hint];
    if (network) forms.push('How many neighbors?', 'How many neighbors does this node have?');
    const normalized = text => text.toLowerCase().replace(/[?!.]$/, '').replaceAll('’', "'");
    if (forms.some(text => normalized(text) === normalized(request))) {
      active = actionCommand;
      result.hidden = false;
      message.hidden = true;
    } else if (command === contextCommand && !args.length) {
      active = contextCommand;
      message.textContent = context;
    } else {
      active = '/help';
      const help = commands.map(([cmd, description]) => cmd + '\n  ' + description).join('\n');
      message.textContent = (query === '/help' ? 'Available in this demo:' : 'Try one of these demo commands:') + '\n\n' + help;
    }
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      reply.animate([{opacity: .3, transform: 'translateY(4px)'}, {opacity: 1, transform: 'none'}], 220);
    }
  }

  function submit(value) {
    const command = value.trim() || '/help';
    if (history.at(-1) !== command) history.push(command);
    index = history.length;
    input.value = saved = '';
    run(command);
  }
  for (const [command, description] of commands) {
    const shortcut = document.createElement('button');
    shortcut.textContent = command.split(' ')[0];
    shortcut.title = description;
    shortcut.onclick = () => submit(command);
    shortcuts.append(shortcut);
  }
  shell.querySelector('form').onsubmit = event => {
    event.preventDefault();
    submit(input.value);
  };
  input.onkeydown = event => {
    if (event.key === 'Escape') {
      input.value = ''; index = history.length;
    }
    if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    if (index === history.length) saved = input.value;
    index = Math.min(history.length, Math.max(0, index + (event.key === 'ArrowUp' ? -1 : 1)));
    input.value = history[index] ?? saved;
    input.setSelectionRange(input.value.length, input.value.length);
  };
  return newContext => {
    context = newContext;
    run(active === contextCommand ? contextCommand : question);
  };
}
