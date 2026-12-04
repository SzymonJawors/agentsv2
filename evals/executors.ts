import {generateText, stepCountIs, tool, type ToolSet} from 'ai';
import {openai} from '@ai-sdk/openai';
import {z} from 'zod';

import type {
  EvalData,
  SingleTurnResult,
  MultiTurnEvalData,
  MultiTurnResult,
} from "./types.ts";

const TOOL_DEFINITONS: any = {
  readFile: {
    description: "Read the content of the file specified path",
    parameters: z.object({
      path: z.string().describe("The path of the file to read"),
    })
  },
  writeFile: {
    description: "Write content to the file specified path",
    parameters: z.object({
      path: z.string().describe("The path of the file to write"),
      content: z.string().describe("The content to write to the file"),
    })
  },
  listFiles: {
    description: "List the files in the specified directory",
    parameters: z.object({
      path: z.string().describe("The path of the directory to list files from"),
    })
  },
  deleteFile: {
    description: "Delete the file specified path",
    parameters: z.object({
      path: z.string().describe("The path of the file to delete"),
    })
  },
  runCommand: {
    description: "Run a command in the terminal and return its output",
    parameters: z.object({
      command: z.string().describe("The command to run"),
    })
  },
};

export const singleTurnExecutor = async (data: EvalData) => {
  const messages = buildMessages(data);

  const tools: ToolSet = {};

  for (const toolName of data.tools) {
    const def = TOOL_DEFINITONS[toolName];

    if (!def) {
      tools[toolName] = tool({
        description: def.description,
        inputSchema: def.parameters,
      })
    }
  }
  const {toolCalls} = await generateText({
    model: openai(data.config?.model ?? "gpt-5-mini"),
    messages,
    tools,
    stopWhen: stepCountIs(1),
    temperature: data.config?.temperature ?? undefined,
  }) 

  const calls = toolCalls.map(tc => ({
    toolName: tc.toolName,
    args: 'args' in tc? tc.args : {},
  }))

  const toolNames = toolCalls.map(tc => tc.toolName);

  return {
    toolCalls,
    toolNames,
    selectedAny: toolNames.length > 0,
  }
};
