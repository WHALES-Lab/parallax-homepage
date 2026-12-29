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
  const comparison = answer.querySelector('.comparison');
  const compareQuestion = 'How does this compare with my last selection?';
  const contextQuestion = network ? 'Which node did I select?' : 'What did I highlight in Zotero?';
  const hint = network ? 'Count neighbors' : 'Summarize this passage';
  const commands = [
    [actionCommand + ' ' + hint, network ? 'Connections' : 'Draft text', question],
    [contextCommand, network ? 'Node details' : 'Source passage', contextQuestion]
  ];
  if (comparison) reply.append(comparison);
  let canCompare = false;

  function run(value) {
    const query = value.trim() || '/help';
    const [command, ...args] = query.toLowerCase().split(/\s+/);
    line.textContent = query;
    result.hidden = true;
    if (comparison) comparison.hidden = true;
    message.hidden = false;
    const request = command === actionCommand ? args.join(' ') || hint : query;
    const forms = [question, hint];
    if (network) forms.push('How many neighbors?', 'How many neighbors does this node have?');
    const normalized = text => text.toLowerCase().replace(/[?!.]$/, '').replaceAll('’', "'");
    if (forms.some(text => normalized(text) === normalized(request))) {
      active = actionCommand;
      result.hidden = false;
      message.hidden = true;
    } else if ((command === contextCommand && !args.length) || normalized(contextQuestion) === normalized(query)) {
      active = contextCommand;
      message.textContent = context;
    } else if (comparison && (query === '/compare' || normalized(query) === normalized(compareQuestion))) {
      if (canCompare) {
        active = '/compare';
        comparison.hidden = false;
        message.hidden = true;
      } else {
        active = '';
        message.textContent = 'Select a second node to compare its neighbors with the first.';
      }
    } else {
      active = '/help';
      const help = commands.map(([cmd,,prompt]) => cmd + '\n' + prompt).join('\n\n');
      message.textContent = (query === '/help' ? 'Available in this demo:' : 'Try one of these demo commands:') + '\n\n' + help;
    }
    for (const button of shortcuts.children) {
      button.setAttribute('aria-pressed',button.dataset.command === active);
    }
    shell.querySelector('.help').setAttribute('aria-pressed',active === '/help');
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
  function addShortcut([command, description, prompt]) {
    const shortcut = document.createElement('button');
    shortcut.dataset.command = command.split(' ')[0];
    shortcut.textContent = description;
    shortcut.title = prompt;
    shortcut.onclick = () => run(prompt);
    shortcuts.append(shortcut);
  }
  commands.forEach(addShortcut);
  shell.querySelector('.help').onclick = () => run('/help');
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
  return (newContext, hasPrevious = false) => {
    context = newContext;
    if (hasPrevious && !canCompare) {
      canCompare = true;
      const compare = ['/compare', 'Compare', compareQuestion];
      commands.push(compare);
      addShortcut(compare);
    }
    const current = commands.find(([cmd]) => cmd.split(' ')[0] === active);
    run(current ? current[2] : question);
  };
}
